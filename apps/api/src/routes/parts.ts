import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { eq, desc, sql, ilike, or } from "drizzle-orm";
import { CreatePartSchema, UpdatePartSchema, PaginationSchema } from "@fab9/shared";
import {
  db,
  refs,
  objects,
  versions,
  createObject,
  createRef,
  createVersion,
  appendEvent,
  getVersionHistory,
  getObjectByHash,
  diffObjects,
} from "@fab9/db";

const SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000001";

export const partRoutes = new Hono();

partRoutes.get("/", zValidator("query", PaginationSchema), async (c) => {
  const { page, limit } = c.req.valid("query");
  const offset = (page - 1) * limit;

  const search = c.req.query("search");

  const baseQuery = db
    .select({
      id: refs.id,
      name: sql<string>`(${objects.content}->>'name')`,
      partNumber: refs.name,
      description: sql<string>`(${objects.content}->>'description')`,
      category: sql<string>`(${objects.content}->>'category')`,
      status: sql<string>`(${objects.content}->>'status')`,
      attributes: sql<Record<string, unknown>>`(${objects.content}->'attributes')`,
      currentHash: refs.currentHash,
      createdAt: refs.createdAt,
      updatedAt: refs.updatedAt,
    })
    .from(refs)
    .innerJoin(objects, eq(refs.currentHash, objects.hash))
    .where(eq(refs.kind, "part"));

  if (search) {
    baseQuery.where(
      or(
        ilike(refs.name, `%${search}%`),
        ilike(sql`(${objects.content}->>'name')`, `%${search}%`),
        ilike(sql`(${objects.content}->>'description')`, `%${search}%`),
      ),
    );
  }

  const items = await baseQuery
    .orderBy(desc(refs.updatedAt))
    .limit(limit)
    .offset(offset);

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(refs)
    .where(eq(refs.kind, "part"));

  return c.json({
    items,
    total: Number(count),
    page,
    limit,
    totalPages: Math.ceil(Number(count) / limit),
  });
});

partRoutes.get("/:id", async (c) => {
  const id = c.req.param("id");

  const [part] = await db
    .select({
      id: refs.id,
      name: sql<string>`(${objects.content}->>'name')`,
      partNumber: refs.name,
      description: sql<string>`(${objects.content}->>'description')`,
      category: sql<string>`(${objects.content}->>'category')`,
      status: sql<string>`(${objects.content}->>'status')`,
      attributes: sql<Record<string, unknown>>`(${objects.content}->'attributes')`,
      currentHash: refs.currentHash,
      createdAt: refs.createdAt,
      updatedAt: refs.updatedAt,
    })
    .from(refs)
    .innerJoin(objects, eq(refs.currentHash, objects.hash))
    .where(eq(refs.id, id));

  if (!part) return c.json({ error: "Part not found" }, 404);

  const versionHistory = await getVersionHistory(db, id);

  return c.json({ ...part, versions: versionHistory });
});

partRoutes.get("/:id/versions/:hash", async (c) => {
  const hash = c.req.param("hash");
  const obj = await getObjectByHash(db, hash);
  if (!obj) return c.json({ error: "Version not found" }, 404);
  return c.json(obj);
});

partRoutes.get("/:id/diff", async (c) => {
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

partRoutes.post("/", zValidator("json", CreatePartSchema), async (c) => {
  const input = c.req.valid("json");
  const { message, ...partData } = input;

  const content = {
    name: partData.name,
    partNumber: partData.partNumber,
    description: partData.description ?? null,
    category: partData.category,
    status: partData.status,
    attributes: partData.attributes ?? null,
  };

  const hash = await createObject(db, "part", content);
  const refId = await createRef(db, "part", partData.partNumber, hash);
  await createVersion(db, refId, hash, null, SYSTEM_USER_ID, message ?? "Initial creation");
  await appendEvent(db, refId, "part", "part.created", content, SYSTEM_USER_ID);

  return c.json({ id: refId, hash, partNumber: partData.partNumber }, 201);
});

partRoutes.patch("/:id", zValidator("json", UpdatePartSchema), async (c) => {
  const id = c.req.param("id");
  const input = c.req.valid("json");
  const { message, ...updates } = input;

  const [ref] = await db.select().from(refs).where(eq(refs.id, id));
  if (!ref) return c.json({ error: "Part not found" }, 404);

  const currentObj = await getObjectByHash(db, ref.currentHash!);
  if (!currentObj) return c.json({ error: "Current version not found" }, 500);

  const currentContent = currentObj.content as Record<string, unknown>;
  const newContent = { ...currentContent };

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      newContent[key] = value;
    }
  }

  const newHash = await createObject(db, "part", newContent);

  if (newHash === ref.currentHash) {
    return c.json({ id, hash: newHash, message: "No changes detected" });
  }

  await createVersion(db, id, newHash, ref.currentHash, SYSTEM_USER_ID, message ?? "Updated");
  await appendEvent(db, id, "part", "part.updated", { previous: ref.currentHash, current: newHash, changes: updates }, SYSTEM_USER_ID);

  return c.json({ id, hash: newHash });
});
