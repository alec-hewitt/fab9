import { createHash } from "node:crypto";
import { eq, desc } from "drizzle-orm";
import type { Database } from "./client";
import { objects, refs, versions, events } from "./schema/index";

export function computeHash(content: unknown): string {
  const serialized = JSON.stringify(content, Object.keys(content as object).sort());
  return createHash("sha256").update(serialized).digest("hex");
}

export async function createObject(
  db: Database,
  kind: string,
  content: Record<string, unknown>,
): Promise<string> {
  const hash = computeHash(content);
  await db
    .insert(objects)
    .values({ hash, kind, content })
    .onConflictDoNothing({ target: objects.hash });
  return hash;
}

export async function createRef(
  db: Database,
  kind: string,
  name: string,
  hash: string,
): Promise<string> {
  const [ref] = await db.insert(refs).values({ kind, name, currentHash: hash }).returning();
  return ref.id;
}

export async function createVersion(
  db: Database,
  refId: string,
  hash: string,
  parentHash: string | null,
  authorId: string,
  message?: string,
): Promise<void> {
  await db.insert(versions).values({ hash, parentHash, refId, authorId, message });
  await db.update(refs).set({ currentHash: hash, updatedAt: new Date() }).where(eq(refs.id, refId));
}

export async function getVersionHistory(
  db: Database,
  refId: string,
) {
  return db
    .select()
    .from(versions)
    .where(eq(versions.refId, refId))
    .orderBy(desc(versions.createdAt));
}

export async function getObjectByHash(db: Database, hash: string) {
  const [obj] = await db.select().from(objects).where(eq(objects.hash, hash));
  return obj ?? null;
}

export async function appendEvent(
  db: Database,
  aggregateId: string,
  aggregateKind: string,
  eventType: string,
  payload: Record<string, unknown>,
  actorId: string,
): Promise<void> {
  await db.insert(events).values({ aggregateId, aggregateKind, eventType, payload, actorId });
}

export function diffObjects(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
): { added: string[]; removed: string[]; changed: string[] } {
  const allKeys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const added: string[] = [];
  const removed: string[] = [];
  const changed: string[] = [];

  for (const key of allKeys) {
    if (!(key in a)) added.push(key);
    else if (!(key in b)) removed.push(key);
    else if (JSON.stringify(a[key]) !== JSON.stringify(b[key])) changed.push(key);
  }

  return { added, removed, changed };
}
