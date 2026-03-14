import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { eq, desc, sql, and } from "drizzle-orm";
import { CreateBomSchema, UpdateBomSchema, PaginationSchema } from "@fab9/shared";
import type { BomTreeNode } from "@fab9/shared";
import {
  db,
  refs,
  objects,
  edges,
  createObject,
  createRef,
  createVersion,
  appendEvent,
  getVersionHistory,
  getObjectByHash,
  diffObjects,
} from "@fab9/db";

const SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000001";

export const bomRoutes = new Hono();

bomRoutes.get("/", zValidator("query", PaginationSchema), async (c) => {
  const { page, limit } = c.req.valid("query");
  const offset = (page - 1) * limit;

  const items = await db
    .select({
      id: refs.id,
      name: sql<string>`(${objects.content}->>'name')`,
      description: sql<string>`(${objects.content}->>'description')`,
      parentPartId: sql<string>`(${objects.content}->>'parentPartId')`,
      status: sql<string>`(${objects.content}->>'status')`,
      lineCount: sql<number>`jsonb_array_length(${objects.content}->'lines')`,
      currentHash: refs.currentHash,
      createdAt: refs.createdAt,
      updatedAt: refs.updatedAt,
    })
    .from(refs)
    .innerJoin(objects, eq(refs.currentHash, objects.hash))
    .where(eq(refs.kind, "bom"))
    .orderBy(desc(refs.updatedAt))
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(refs)
    .where(eq(refs.kind, "bom"));

  return c.json({
    items,
    total: Number(count),
    page,
    limit,
    totalPages: Math.ceil(Number(count) / limit),
  });
});

bomRoutes.get("/:id", async (c) => {
  const id = c.req.param("id");

  const [bom] = await db
    .select({
      id: refs.id,
      name: sql<string>`(${objects.content}->>'name')`,
      description: sql<string>`(${objects.content}->>'description')`,
      parentPartId: sql<string>`(${objects.content}->>'parentPartId')`,
      status: sql<string>`(${objects.content}->>'status')`,
      lines: sql<unknown>`(${objects.content}->'lines')`,
      currentHash: refs.currentHash,
      createdAt: refs.createdAt,
      updatedAt: refs.updatedAt,
    })
    .from(refs)
    .innerJoin(objects, eq(refs.currentHash, objects.hash))
    .where(eq(refs.id, id));

  if (!bom) return c.json({ error: "BOM not found" }, 404);

  const versionHistory = await getVersionHistory(db, id);

  return c.json({ ...bom, versions: versionHistory });
});

bomRoutes.get("/:id/tree", async (c) => {
  const id = c.req.param("id");
  const maxDepth = parseInt(c.req.query("depth") ?? "10", 10);

  const [bom] = await db
    .select({ content: objects.content })
    .from(refs)
    .innerJoin(objects, eq(refs.currentHash, objects.hash))
    .where(eq(refs.id, id));

  if (!bom) return c.json({ error: "BOM not found" }, 404);

  const bomContent = bom.content as { lines: Array<{ partId: string; quantity: number; referenceDesignator?: string }> };

  async function buildTree(
    lines: typeof bomContent.lines,
    depth: number,
  ): Promise<BomTreeNode[]> {
    if (depth >= maxDepth) return [];

    const nodes: BomTreeNode[] = [];
    for (const line of lines) {
      const [partRef] = await db
        .select({
          id: refs.id,
          name: sql<string>`(${objects.content}->>'name')`,
          partNumber: refs.name,
        })
        .from(refs)
        .innerJoin(objects, eq(refs.currentHash, objects.hash))
        .where(eq(refs.id, line.partId));

      if (!partRef) continue;

      const childBoms = await db
        .select({ id: refs.id, content: objects.content })
        .from(refs)
        .innerJoin(objects, eq(refs.currentHash, objects.hash))
        .where(and(eq(refs.kind, "bom"), sql`${objects.content}->>'parentPartId' = ${line.partId}`));

      let children: BomTreeNode[] = [];
      if (childBoms.length > 0) {
        const childContent = childBoms[0].content as typeof bomContent;
        children = await buildTree(childContent.lines ?? [], depth + 1);
      }

      nodes.push({
        partId: line.partId,
        partNumber: partRef.partNumber,
        partName: partRef.name,
        quantity: line.quantity,
        referenceDesignator: line.referenceDesignator ?? null,
        children,
      });
    }
    return nodes;
  }

  const tree = await buildTree(bomContent.lines, 0);
  return c.json({ bomId: id, tree });
});

bomRoutes.get("/:id/diff", async (c) => {
  const hashA = c.req.query("a");
  const hashB = c.req.query("b");
  if (!hashA || !hashB) return c.json({ error: "Both ?a= and ?b= hashes required" }, 400);

  const [objA, objB] = await Promise.all([
    getObjectByHash(db, hashA),
    getObjectByHash(db, hashB),
  ]);

  if (!objA || !objB) return c.json({ error: "One or both versions not found" }, 404);

  const diff = diffObjects(
    objA.content as Record<string, unknown>,
    objB.content as Record<string, unknown>,
  );

  return c.json({
    a: { hash: hashA, content: objA.content },
    b: { hash: hashB, content: objB.content },
    diff,
  });
});

bomRoutes.post("/", zValidator("json", CreateBomSchema), async (c) => {
  const input = c.req.valid("json");
  const { message, ...bomData } = input;

  const [parentPart] = await db.select().from(refs).where(eq(refs.id, bomData.parentPartId));
  if (!parentPart) return c.json({ error: "Parent part not found" }, 400);

  const content = {
    name: bomData.name,
    description: bomData.description ?? null,
    parentPartId: bomData.parentPartId,
    status: bomData.status,
    lines: bomData.lines,
  };

  const hash = await createObject(db, "bom", content);
  const bomName = `BOM-${parentPart.name}`;
  const refId = await createRef(db, "bom", bomName, hash);
  await createVersion(db, refId, hash, null, SYSTEM_USER_ID, message ?? "Initial creation");

  for (const line of bomData.lines) {
    await db.insert(edges).values({
      sourceId: parentPart.id,
      targetId: line.partId,
      kind: "contains",
      metadata: { quantity: line.quantity, referenceDesignator: line.referenceDesignator },
      validFrom: hash,
    });
  }

  await appendEvent(db, refId, "bom", "bom.created", { name: bomName, lineCount: bomData.lines.length }, SYSTEM_USER_ID);

  return c.json({ id: refId, hash, name: bomName }, 201);
});

bomRoutes.patch("/:id", zValidator("json", UpdateBomSchema), async (c) => {
  const id = c.req.param("id");
  const input = c.req.valid("json");
  const { message, ...updates } = input;

  const [ref] = await db.select().from(refs).where(eq(refs.id, id));
  if (!ref) return c.json({ error: "BOM not found" }, 404);

  const currentObj = await getObjectByHash(db, ref.currentHash!);
  if (!currentObj) return c.json({ error: "Current version not found" }, 500);

  const currentContent = currentObj.content as Record<string, unknown>;
  const newContent = { ...currentContent };

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      newContent[key] = value;
    }
  }

  const newHash = await createObject(db, "bom", newContent);

  if (newHash === ref.currentHash) {
    return c.json({ id, hash: newHash, message: "No changes detected" });
  }

  await createVersion(db, id, newHash, ref.currentHash, SYSTEM_USER_ID, message ?? "Updated");
  await appendEvent(db, id, "bom", "bom.updated", { previous: ref.currentHash, current: newHash }, SYSTEM_USER_ID);

  return c.json({ id, hash: newHash });
});
