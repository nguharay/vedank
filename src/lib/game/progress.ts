import { eq, and, sql } from "drizzle-orm";
import { leagueAt, leagueCutoff } from "./rankLeague";
import { getDb } from "@/db";
import { stageOutcome } from "./state";
import { topicProgress, arenaProgress, users, inventory, mistakes } from "@/db/schema";
import { reviewable } from "./reviewable";
import { TOPICS, QUESTIONS_PER_STAGE, STAGE_COUNT, GUEST_TOPICS } from "./topics";
import { PUZZLES } from "./matchstick";
import type { ProgressState, TopicProgressRow } from "./state";

export type { ProgressState, TopicProgressRow };
export { totalGems, levelInfo } from "./state";

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}
function daysBetween(a: string, b: string) {
  return Math.round((new Date(a + "T00:00:00Z").getTime() - new Date(b + "T00:00:00Z").getTime()) / 86_400_000);
}
function ri(a: number, b: number) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}
// 60% small, 30% medium, 10% jackpot — variable reward on first play of the day.
/* The gem chest is a streak reward, not a daily one: it opens on day 5, day 7
   and every 7th day after that, and grows with the streak. Opening the app
   every day is rewarded with the card gift instead (client side). */
export function chestDay(streak: number): boolean {
  return streak === 5 || (streak >= 7 && streak % 7 === 0);
}
function rollChestReward(streak: number): number {
  const r = Math.random();
  const base = r < 0.1 ? ri(120, 200) : r < 0.4 ? ri(50, 80) : ri(20, 40);
  return base + Math.min(streak, 60) * 5;
}

export type DailyStreakInfo = {
  dailyStreak: number;
  bestDailyStreak: number;
  isNewDay: boolean;
  preferredLang: "en" | "ja";
  bonusGems: number;
  chestReward: number | null;
  /* true when a Streak Freeze was just spent to cover a missed day */
  streakFrozen: boolean;
};

// Called once per app-open (from the home page server component) — not tied
// to signing in, since a JWT session can persist across days without a
// fresh login. Advances the calendar streak at most once per calendar day,
// and on that first visit of the day also rolls a daily mystery chest reward.
export async function touchDailyStreak(userId: string): Promise<DailyStreakInfo> {
  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = rows[0];
  if (!user) return { dailyStreak: 0, bestDailyStreak: 0, isNewDay: false, preferredLang: "en", bonusGems: 0, chestReward: null, streakFrozen: false };

  const preferredLang: "en" | "ja" = user.preferredLang === "ja" ? "ja" : "en";
  const today = todayUTC();
  if (user.lastActiveDate === today) {
    return {
      dailyStreak: user.dailyStreak,
      bestDailyStreak: user.bestDailyStreak,
      isNewDay: false,
      preferredLang,
      bonusGems: user.bonusGems,
      chestReward: null,
      streakFrozen: false,
    };
  }

  const gap = user.lastActiveDate ? daysBetween(today, user.lastActiveDate) : null;

  /* A gap of 2 means exactly one day was missed. A held Streak Freeze covers
     it: consume one and carry the streak. Wider gaps are not coverable — a
     freeze forgives a slip, it does not bank a holiday. The conditional UPDATE
     is the whole guard, so two app-opens racing can only spend one freeze. */
  let frozeOver = false;
  if (gap === 2) {
    const spent = await db
      .update(inventory)
      .set({ streakFreezes: sql`${inventory.streakFreezes} - 1`, freezeUsedOn: today, updatedAt: new Date() })
      .where(and(eq(inventory.userId, userId), sql`${inventory.streakFreezes} > 0`))
      .returning({ userId: inventory.userId });
    frozeOver = spent.length > 0;
  }

  const nextStreak = gap === 1 || frozeOver ? user.dailyStreak + 1 : 1;
  const nextBest = Math.max(user.bestDailyStreak, nextStreak);
  const chestReward = chestDay(nextStreak) ? rollChestReward(nextStreak) : null;
  const nextBonusGems = user.bonusGems + (chestReward ?? 0);

  await db
    .update(users)
    .set({ lastActiveDate: today, dailyStreak: nextStreak, bestDailyStreak: nextBest, bonusGems: nextBonusGems })
    .where(eq(users.id, userId));

  return {
    dailyStreak: nextStreak,
    bestDailyStreak: nextBest,
    isNewDay: true,
    preferredLang,
    bonusGems: nextBonusGems,
    chestReward,
    streakFrozen: frozeOver,
  };
}

export async function loadProgress(userId: string): Promise<ProgressState> {
  const db = getDb();
  const [tRows, aRows] = await Promise.all([
    db.select().from(topicProgress).where(eq(topicProgress.userId, userId)),
    db.select().from(arenaProgress).where(eq(arenaProgress.userId, userId)),
  ]);

  const topics: Record<string, TopicProgressRow> = {};
  for (const t of TOPICS) topics[t.id] = { cleared: 0, stageStars: {} };
  for (const row of tRows) {
    topics[row.topicId] = {
      cleared: row.cleared,
      stageStars: (row.stageStars as Record<string, number>) || {},
    };
  }

  const solved: Record<string, boolean> = {};
  const bestMoves: Record<string, number> = {};
  for (const row of aRows) {
    solved[row.puzzleId] = row.solved;
    if (row.bestMoves != null) bestMoves[row.puzzleId] = row.bestMoves;
  }

  return { topics, arena: { solved, bestMoves } };
}

export type StageResult = {
  stars: number;
  passed: boolean;
  justUnlocked: boolean;
  gemsGained: number;
};

export async function submitStageResult(
  userId: string,
  topicId: string,
  stageN: number,
  correct: number
): Promise<StageResult> {
  const db = getDb();
  const { stars, passed } = stageOutcome(correct, stageN, 0);

  const rows = await db
    .select()
    .from(topicProgress)
    .where(and(eq(topicProgress.userId, userId), eq(topicProgress.topicId, topicId)));
  const existing = rows[0];
  const prevCleared = existing?.cleared ?? 0;
  const prevStars: Record<string, number> = (existing?.stageStars as Record<string, number>) || {};

  const nextStars = { ...prevStars };
  if (stars > (nextStars[String(stageN)] || 0)) nextStars[String(stageN)] = stars;
  const { justUnlocked, gemsGained } = stageOutcome(correct, stageN, prevCleared);
  const nextCleared = justUnlocked ? stageN : prevCleared;

  if (existing) {
    await db
      .update(topicProgress)
      .set({ cleared: nextCleared, stageStars: nextStars, updatedAt: new Date() })
      .where(and(eq(topicProgress.userId, userId), eq(topicProgress.topicId, topicId)));
  } else {
    await db.insert(topicProgress).values({
      userId,
      topicId,
      cleared: nextCleared,
      stageStars: nextStars,
    });
  }

  return { stars, passed, justUnlocked, gemsGained };
}

/* Carrying a guest's play into their new account. Merges rather than
   overwrites — take the better of each — so signing in on a device where you
   had also played as a guest can never cost you stars. */
export async function importGuestProgress(
  userId: string,
  incoming: ProgressState
): Promise<{ ok: boolean; topics: number }> {
  const db = getDb();
  /* A guest can only have played the free topics, so only those are taken
     from the browser — anything else (another topic, a made-up id) was not
     earned as a guest and is ignored. Without this, editing localStorage
     before signing up put a full board on the leaderboard. */
  const guestTopics = new Set(TOPICS.slice(0, GUEST_TOPICS).map((tp) => tp.id));
  const entries = Object.entries(incoming?.topics ?? {}).filter(([id]) => guestTopics.has(id));
  if (!entries.length) return { ok: true, topics: 0 };

  const existing = await db
    .select()
    .from(topicProgress)
    .where(eq(topicProgress.userId, userId));
  const byId = new Map(existing.map((r) => [r.topicId, r]));

  let written = 0;
  for (const [topicId, row] of entries.slice(0, 64)) {
    const cleared = Math.max(0, Math.min(STAGE_COUNT, Number(row?.cleared) || 0));
    const starsIn: Record<string, number> = {};
    for (const [k, v] of Object.entries(row?.stageStars ?? {})) {
      const n = Number(v);
      if (Number.isInteger(n) && n >= 0 && n <= 3) starsIn[String(k)] = n;
    }
    const prev = byId.get(topicId);
    const prevStars: Record<string, number> = (prev?.stageStars as Record<string, number>) || {};
    const merged = { ...prevStars };
    for (const [k, v] of Object.entries(starsIn)) merged[k] = Math.max(merged[k] || 0, v);
    const nextCleared = Math.max(prev?.cleared ?? 0, cleared);

    if (prev) {
      await db
        .update(topicProgress)
        .set({ cleared: nextCleared, stageStars: merged, updatedAt: new Date() })
        .where(and(eq(topicProgress.userId, userId), eq(topicProgress.topicId, topicId)));
    } else {
      await db.insert(topicProgress).values({ userId, topicId, cleared: nextCleared, stageStars: merged });
    }
    written++;
  }
  return { ok: true, topics: written };
}

export async function submitPuzzleSolved(userId: string, puzzleId: string, moves: number) {
  const db = getDb();
  const rows = await db
    .select()
    .from(arenaProgress)
    .where(and(eq(arenaProgress.userId, userId), eq(arenaProgress.puzzleId, puzzleId)));
  const existing = rows[0];
  const alreadySolved = existing?.solved ?? false;
  const bestMoves =
    existing?.bestMoves != null ? Math.min(existing.bestMoves, moves) : moves;

  if (existing) {
    await db
      .update(arenaProgress)
      .set({ solved: true, bestMoves, updatedAt: new Date() })
      .where(and(eq(arenaProgress.userId, userId), eq(arenaProgress.puzzleId, puzzleId)));
  } else {
    await db.insert(arenaProgress).values({ userId, puzzleId, solved: true, bestMoves });
  }
  return { alreadySolved, bestMoves };
}

/* ---------- the Rank board ----------
   One clear rule a child can follow: the more lessons you clear, the higher
   you are. Ties go to more ⭐ stars, then to whoever got there first. Games,
   gems and puzzles don't count — those have their own boards (league, race).
   Players who haven't cleared a lesson yet aren't ranked. */
export const LESSONS_TOTAL = TOPICS.length * STAGE_COUNT;

export type LeaderboardEntry = {
  userId: string;
  name: string;
  lessons: number;       /* lesson stages cleared, out of LESSONS_TOTAL */
  stars: number;         /* ⭐ earned across those stages (3 a stage at most) */
  dailyStreak: number;
  topics: number;        /* topics finished: every stage cleared */
  misses: number;        /* my own "Fix Your Misses" count (0 for everyone else: private) */
  league: number;        /* Rank league tier, see rankLeague.ts (0 if not ranked yet) */
};

export type LeaderboardData = {
  top: LeaderboardEntry[];
  me: (LeaderboardEntry & { position: number | null }) | null;   /* position null = not ranked yet */
  above: LeaderboardEntry | null;                                /* the player one place above me: "N more to pass X" */
  below: LeaderboardEntry | null;                                /* the player one place below me: "X is catching up" */
  nextGate: LeaderboardEntry | null;                             /* the last player inside the next league up: pass them to move up */
  total: number;                                                 /* how many players are ranked */
  crown?: string | null;                                         /* who wears 👑: the top player whose misses are all fixed */
  lessonsTotal: number;
};

export async function getLeaderboard(
  currentUserId: string,
  limit = 30
): Promise<LeaderboardData> {
  const db = getDb();
  const [userRows, tRows, missRows] = await Promise.all([
    db.select({ id: users.id, name: users.name, dailyStreak: users.dailyStreak }).from(users),
    db.select().from(topicProgress),
    /* misses waiting to be fixed, per player: the crown needs this list
       cleared. A day's grace: a miss made (or come round again) today does
       not take the crown away until it has waited a whole day unfixed. */
    db.select({ userId: mistakes.userId, n: sql<number>`count(*)::int` }).from(mistakes)
      .where(and(eq(mistakes.retired, false), reviewable, sql`${mistakes.dueAt} <= now() - interval '1 day'`))
      .groupBy(mistakes.userId),
  ]);
  const missOf = new Map(missRows.map((r) => [r.userId, Number(r.n) || 0]));

  const live = new Set(TOPICS.map((t) => t.id));
  const agg = new Map<string, { lessons: number; stars: number; topics: number; at: number }>();
  for (const row of tRows) {
    const a = agg.get(row.userId) ?? { lessons: 0, stars: 0, topics: 0, at: 0 };
    a.lessons += Math.max(0, Math.min(STAGE_COUNT, row.cleared || 0));
    if (live.has(row.topicId) && (row.cleared || 0) >= STAGE_COUNT) a.topics++;
    for (const v of Object.values((row.stageStars as Record<string, number>) || {})) a.stars += Math.max(0, Math.min(3, v || 0));
    a.at = Math.max(a.at, row.updatedAt.getTime());
    agg.set(row.userId, a);
  }

  const all = userRows.map((u) => {
    const a = agg.get(u.id) ?? { lessons: 0, stars: 0, topics: 0, at: 0 };
    return { userId: u.id, name: u.name, lessons: a.lessons, stars: a.stars, topics: a.topics, dailyStreak: u.dailyStreak, at: a.at };
  });
  const ranked = all.filter((e) => e.lessons > 0)
    .sort((x, y) => y.lessons - x.lessons || y.stars - x.stars || x.at - y.at);
  const n = ranked.length;
  const pos = new Map(ranked.map((e, i) => [e.userId, i + 1]));
  const strip = (e: (typeof all)[number]): LeaderboardEntry => {
    const p = pos.get(e.userId);
    return { userId: e.userId, name: e.name, lessons: e.lessons, stars: e.stars, dailyStreak: e.dailyStreak, topics: e.topics, misses: e.userId === currentUserId ? missOf.get(e.userId) ?? 0 : 0, league: p ? leagueAt(p, n) : 0 };
  };

  const top = ranked.slice(0, limit).map(strip);
  const idx = ranked.findIndex((e) => e.userId === currentUserId);
  const mine = all.find((e) => e.userId === currentUserId);
  const me = mine ? { ...strip(mine), position: idx >= 0 ? idx + 1 : null } : null;
  const above = idx > 0 ? strip(ranked[idx - 1]) : idx < 0 && n ? strip(ranked[n - 1]) : null;
  const below = idx >= 0 && idx + 1 < n ? strip(ranked[idx + 1]) : null;
  const myTier = idx >= 0 ? leagueAt(idx + 1, n) : -1;
  const nextGate = myTier < 3 && n ? strip(ranked[Math.min(n, leagueCutoff(myTier + 1, n)) - 1]) : null;
  /* 👑 goes to the highest-ranked player with no misses waiting: being first
     is not enough while "Fix Your Misses" still has questions in it */
  const crown = ranked.find((e) => (missOf.get(e.userId) ?? 0) === 0)?.userId ?? null;
  return { top, me, above, below, nextGate: nextGate && nextGate.userId !== currentUserId ? nextGate : null, total: n, lessonsTotal: LESSONS_TOTAL, crown };
}

export { QUESTIONS_PER_STAGE, PUZZLES };
