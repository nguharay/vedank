import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { dailyChallenge, users } from "@/db/schema";
import { DAILY_QUESTIONS, scoreDaily, todayKey } from "./daily";

/* One attempt a day, saved as it goes. Start makes the row (total 0), every
   answer moves `answered` on by one, and the last one fills in the total, time
   and points. Quitting therefore changes nothing: the next Start carries on at
   the same question, and the clock has been running since the first Start. */
export type DailyStatus = {
  day: string;
  played: boolean;             /* finished */
  startedAt: number | null;    /* under way or finished: when it was started */
  answered: number;
  correct: number;
  total: number;
  points: number;
};

const dayRow = async (userId: string, day: string) =>
  (await getDb().select().from(dailyChallenge)
    .where(and(eq(dailyChallenge.userId, userId), eq(dailyChallenge.day, day))).limit(1))[0];

function statusOf(day: string, row: typeof dailyChallenge.$inferSelect | undefined): DailyStatus {
  const played = !!row && row.total > 0;
  return {
    day, played,
    startedAt: row ? row.playedAt.getTime() : null,
    answered: played ? row.total : row?.answered ?? 0,
    correct: row?.correct ?? 0,
    total: played ? row.total : DAILY_QUESTIONS,
    points: row?.points ?? 0,
  };
}

export async function getDailyStatus(userId: string, tz?: string): Promise<DailyStatus> {
  const day = todayKey(tz);
  return statusOf(day, await dayRow(userId, day));
}

/** Starts today's attempt, or returns the one already under way. */
export async function startDaily(userId: string, tz?: string): Promise<DailyStatus> {
  const day = todayKey(tz);
  await getDb().insert(dailyChallenge).values({ userId, day }).onConflictDoNothing();
  return statusOf(day, await dayRow(userId, day));
}

/** Saves the answer to question idx. Only the next unanswered question counts,
 * so a repeat, a second tab or a replay leaves the attempt as it is. The day
 * comes from Start: a challenge begun just before 9:00 can still be finished. */
export async function answerDaily(userId: string, day: string, idx: number, ok: boolean, tz?: string): Promise<DailyStatus> {
  const today = todayKey(tz);
  if (day !== today && day !== dayBefore(today)) return getDailyStatus(userId, tz);
  const row = await dayRow(userId, day);
  if (!row || row.total > 0 || row.answered !== idx || idx >= DAILY_QUESTIONS) return statusOf(day, row);

  const correct = row.correct + (ok ? 1 : 0);
  const elapsedMs = Math.max(0, Date.now() - row.playedAt.getTime());
  const last = idx + 1 === DAILY_QUESTIONS;
  await getDb().update(dailyChallenge)
    .set({
      answered: idx + 1, correct,
      ...(last ? { total: DAILY_QUESTIONS, elapsedMs, points: scoreDaily(correct, elapsedMs) } : {}),
    })
    .where(and(eq(dailyChallenge.userId, userId), eq(dailyChallenge.day, day),
      eq(dailyChallenge.answered, idx), eq(dailyChallenge.total, 0)));
  return statusOf(day, await dayRow(userId, day));
}

/* ---------- today's Daily Challenge winners ----------
   A winner is anyone who got every question right, fastest first. Each one
   carries a streak: perfect days in a row ending on the day shown (1 = just
   that day). Before anyone has a perfect score today, yesterday's winners are
   shown instead, so the card on Home is never empty in the morning.
   `close` is today's 9 out of 10 players, fastest first: a cheer for
   nearly getting there. */
export type DailyWinner = { userId: string; name: string; secs: number; streak: number; isMe: boolean };
export type DailyClose = { userId: string; name: string; isMe: boolean };
export type DailyWinners = { day: string; isToday: boolean; winners: DailyWinner[]; close: DailyClose[] };
const WINNER_LIMIT = 40, STREAK_LOOKBACK = 120;
const dayBefore = (day: string, n = 1) => { const d = new Date(day + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };

export async function getDailyWinners(viewerId: string, tz?: string): Promise<DailyWinners> {
  const db = getDb();
  const perfect = sql`${dailyChallenge.total} > 0 and ${dailyChallenge.correct} >= ${dailyChallenge.total}`;
  const nearly = sql`${dailyChallenge.total} > 0 and ${dailyChallenge.correct} = ${dailyChallenge.total} - 1`;
  const on = (day: string, which = perfect) => db
    .select({ userId: dailyChallenge.userId, ms: dailyChallenge.elapsedMs, name: users.name, username: users.username })
    .from(dailyChallenge).innerJoin(users, eq(users.id, dailyChallenge.userId))
    .where(and(eq(dailyChallenge.day, day), which))
    .orderBy(dailyChallenge.elapsedMs).limit(WINNER_LIMIT);
  const nameOf = (r: { name: string | null; username: string | null }) => r.name?.trim() || r.username || "Player";

  const today = todayKey(tz);
  let day = today;
  const [first, closeRows] = await Promise.all([on(today), on(today, nearly)]);
  let rows = first;
  const close = closeRows.map((r) => ({ userId: r.userId, name: nameOf(r), isMe: r.userId === viewerId }));
  if (!rows.length) { day = dayBefore(today); rows = await on(day); }
  if (!rows.length) return { day: today, isToday: true, winners: [], close };

  const past = await db.select({ userId: dailyChallenge.userId, day: dailyChallenge.day }).from(dailyChallenge)
    .where(and(inArray(dailyChallenge.userId, rows.map((r) => r.userId)), lt(dailyChallenge.day, day),
      sql`${dailyChallenge.day} >= ${dayBefore(day, STREAK_LOOKBACK)}`, perfect));
  const won = new Set(past.map((r) => `${r.userId}|${String(r.day)}`));
  return {
    day, isToday: day === today,
    winners: rows.map((r) => {
      let streak = 1;
      for (let d = dayBefore(day); won.has(`${r.userId}|${d}`); d = dayBefore(d)) streak++;
      return { userId: r.userId, name: nameOf(r), secs: Math.round(r.ms / 1000), streak, isMe: r.userId === viewerId };
    }),
    close,
  };
}
