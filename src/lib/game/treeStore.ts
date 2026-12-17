import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { trees } from "@/db/schema";
import { mergeTree, readTree, type TreeState } from "./tree";

/* null: no tree yet, or it could not be read. Never an error: the tree is an
   extra, and the copy on the device is merged in on the next save. */
export async function loadTree(userId: string): Promise<TreeState | null> {
  try {
    const [row] = await getDb().select({ state: trees.state }).from(trees).where(eq(trees.userId, userId)).limit(1);
    return row ? readTree(JSON.stringify(row.state)) : null;
  } catch { return null; }
}

/* Saves this device's tree on top of what the account has; nothing grown or
   found on another device is ever lost. Returns the tree both add up to. */
export async function saveTree(userId: string, incoming: unknown): Promise<TreeState> {
  const db = getDb();
  const [row] = await db.select({ state: trees.state }).from(trees).where(eq(trees.userId, userId)).limit(1);
  const mine = readTree(JSON.stringify(incoming ?? null));
  const state = row ? mergeTree(readTree(JSON.stringify(row.state)), mine) : mine;
  await db.insert(trees).values({ userId, state })
    .onConflictDoUpdate({ target: trees.userId, set: { state, updatedAt: new Date() } });
  return state;
}
