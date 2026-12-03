import "server-only";
import { eq, lt, and, sql as raw } from "drizzle-orm";
import { getDb } from "@/db";
import { partyRooms, raceRooms, tttRooms, users } from "@/db/schema";
import { roomCode, normaliseRoomCode } from "./ttt";
import {
  PARTY_GAMES, PARTY_ROOM_MAX, PARTY_COUNTDOWN_MS, BUZZ_QS, BUZZ_Q_MS, BUZZ_GAP_MS,
  bingoCalls, bingoCard, bingoCalled, hasBingo,
  myPartyQuestion, buzzQuestion, partyStatus, buildPartyView, isRaceGame, RACE_GOAL,
  towerKey, towerVal, towerGain, towerPlayer,
  isTurfGame, turfN, turfKey, turfPKey, turfVal, turfQuestion, turfIsMine, turfLocked, turfOwnerSlot, turfFinaleOn, turfGoldTiles, turfNeighbours, turfLinesThrough, turfLineHeld, turfLineKey,
  TURF_SHIELD_MS, TURF_LOCK_MS,
  type PartyGame, type PartyPlayer, type PartyState, type PartyView,
} from "./party";
import { targetInfo, targetPuzzle, tDecode, tRun, tAttemptStr, TARGET_MAX_TRIES } from "./target";
import { vaultInfo, vaultPuzzle, vaultDeal, vaultMoveStr, VAULT_MAX_GUESSES } from "./vault";

/* tower ledger: add `by` to one counter in state.waves (missing counts as 0) */
const bumpSql = (code: string, round: number, key: string, by: number) => raw`
  update party_rooms
     set state = jsonb_set(state, array['waves', ${key}::text], to_jsonb(coalesce((state->'waves'->>${key}::text)::int, 0) + ${by}::int)),
         updated_at = now()
   where code = ${code}::text and (state->>'round')::int = ${round}::int`;

/* turf board: set several waves keys at once (one nested jsonb_set per key) */
const setWavesSql = (code: string, round: number, pairs: [string, number][], guard = raw``) => {
  let expr = raw`state`;
  for (const [key, val] of pairs) expr = raw`jsonb_set(${expr}, array['waves', ${key}::text], to_jsonb(${val}::bigint))`;
  return raw`update party_rooms set state = ${expr}, updated_at = now()
    where code = ${code}::text and (state->>'round')::int = ${round}::int ${guard} returning code`;
};

/* Party rooms (Tug of War, Buzzer Quiz, Math Bingo, Space Blaster, River Hop) — the rules are in
   party.ts; this file stores them. Same shape as the online race: the host
   makes a room and shares the code, friends join in the lobby, the host
   starts with a few seconds' countdown, and every answer is checked here
   against the seeded sums before it counts. */

type Row = typeof partyRooms.$inferSelect;

export type PartyRoomView = PartyView;

function view(row: Row, userId: string): PartyRoomView {
  return buildPartyView(row.state as PartyState, { code: row.code, hostId: row.hostId, viewerId: userId, now: Date.now() });
}

async function nameOf(id: string) {
  const r = await getDb().select({ name: users.name, username: users.username }).from(users).where(eq(users.id, id)).limit(1);
  return (r[0]?.name?.trim() || r[0]?.username || "-").slice(0, 24);
}
const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const newSlot = () => Math.floor(Math.random() * 1_000_000);

async function load(code: string): Promise<Row | null> {
  const [row] = await getDb().select().from(partyRooms).where(eq(partyRooms.code, normaliseRoomCode(code))).limit(1);
  return row ?? null;
}

/* The buzzer moves on by itself when nobody gets a question in time. Done on
   read, guarded on the question number so two pollers cannot skip twice. */
async function settle(row: Row): Promise<Row> {
  const st = row.state as PartyState;
  if (st.game !== "buzz" || st.startAt === null || st.q >= BUZZ_QS) return row;
  const now = Date.now();
  if (now < st.qAt + BUZZ_Q_MS) return row;
  const next: PartyState = { ...st, wins: [...st.wins.slice(0, st.q), null], q: st.q + 1, qAt: now + BUZZ_GAP_MS };
  const done = await getDb().execute(raw`
    update party_rooms set state = ${JSON.stringify(next)}::text::jsonb, updated_at = now()
     where code = ${row.code}::text and (state->>'q')::int = ${st.q}::int and (state->>'round')::int = ${st.round}::int
     returning code`);
  return done.rows?.length ? { ...row, state: next } : ((await load(row.code)) ?? row);
}

export async function createPartyRoom(userId: string, game: PartyGame): Promise<PartyRoomView> {
  if (!PARTY_GAMES.includes(game)) game = "tug";
  const db = getDb();
  await db.delete(partyRooms).where(lt(partyRooms.createdAt, new Date(Date.now() - 86400_000)));
  const me: PartyPlayer = { name: await nameOf(userId), joinedAt: Date.now(), slot: newSlot(), team: 0, done: 0 };
  for (let tries = 0; tries < 10; tries++) {
    const code = roomCode();
    try {
      const state: PartyState = { game, seed: newSeed(), startAt: null, round: 0, players: { [userId]: me }, q: 0, qAt: 0, wins: [], waves: {} };
      const [row] = await db.insert(partyRooms).values({ code, hostId: userId, state }).returning();
      return view(row, userId);
    } catch { /* code collision: try another */ }
  }
  throw new Error("Could not make a room.");
}

/* Which kind of room a code belongs to. Party, race and tic-tac-toe rooms each
   have their own 4-letter codes, and a friend may type one into the wrong
   "join" box — so every join box can say where the code really goes. */
export type RoomKind = "party" | "race" | "ttt";
export async function roomKindOf(rawCode: string): Promise<RoomKind | null> {
  const code = normaliseRoomCode(rawCode);
  if (code.length !== 4) return null;
  const db = getDb();
  const [p] = await db.select({ c: partyRooms.code }).from(partyRooms).where(eq(partyRooms.code, code)).limit(1);
  if (p) return "party";
  const [r] = await db.select({ c: raceRooms.code }).from(raceRooms).where(eq(raceRooms.code, code)).limit(1);
  if (r) return "race";
  const [t] = await db.select({ c: tttRooms.code }).from(tttRooms).where(eq(tttRooms.code, code)).limit(1);
  return t ? "ttt" : null;
}

export async function joinPartyRoom(userId: string, rawCode: string): Promise<PartyRoomView | { error: string; redirect?: RoomKind }> {
  const code = normaliseRoomCode(rawCode);
  if (code.length !== 4) return { error: "That code doesn't look right." };
  const row = await load(code);
  if (!row) {
    const kind = await roomKindOf(code);
    return kind ? { error: "another-game", redirect: kind } : { error: "No room with that code." };
  }
  const st = row.state as PartyState;
  if (userId in st.players) return view(row, userId);
  if (st.startAt !== null && partyStatus(st, Date.now()) !== "done") return { error: "That game has already started." };
  if (Object.keys(st.players).length >= PARTY_ROOM_MAX) return { error: "That room is full." };
  /* the smaller team (the host re-balances at start anyway) */
  const reds = Object.values(st.players).filter((p) => p.team === 0).length;
  const team: 0 | 1 = reds <= Object.keys(st.players).length - reds ? 0 : 1;
  const me: PartyPlayer = { name: await nameOf(userId), joinedAt: Date.now(), slot: newSlot(), team, done: 0 };
  const res = await getDb().execute(raw`
    update party_rooms
       set state = jsonb_set(state, array['players', ${userId}::text], ${JSON.stringify(me)}::text::jsonb),
           updated_at = now()
     where code = ${code}::text
       and (select count(*) from jsonb_object_keys(state->'players')) < ${PARTY_ROOM_MAX}::int
     returning code`);
  if (!res.rows?.length) return { error: "That room is full." };
  const fresh = await load(code);
  return fresh ? view(fresh, userId) : { error: "No room with that code." };
}

export async function getPartyRoom(userId: string, code: string): Promise<PartyRoomView | null> {
  const row = await load(code);
  return row ? view(await settle(row), userId) : null;
}

/* Host only: start from the lobby, or play again when a game is over. Scores
   reset, a new seed gives new sums, and Tug of War teams are re-dealt
   alternately in join order so they are always even. */
export async function startPartyRoom(userId: string, code: string): Promise<PartyRoomView | { error: string }> {
  const row = await load(code);
  if (!row) return { error: "No such room." };
  if (row.hostId !== userId) return { error: "Only the host can start." };
  const st = row.state as PartyState;
  const status = partyStatus(st, Date.now());
  if (status === "countdown" || status === "playing") return { error: "The game is on." };
  if (Object.keys(st.players).length < 2) return { error: "Wait for a friend to join." };
  const players: Record<string, PartyPlayer> = {};
  Object.entries(st.players).sort((a, b) => a[1].joinedAt - b[1].joinedAt)
    .forEach(([id, p], i) => { players[id] = { ...p, done: 0, team: (i % 2) as 0 | 1 }; });
  const startAt = Date.now() + PARTY_COUNTDOWN_MS;
  const next: PartyState = { ...st, seed: newSeed(), startAt, round: st.round + 1, players, q: 0, qAt: startAt, wins: [], waves: {} };
  const [saved] = await getDb().update(partyRooms).set({ state: next, updatedAt: new Date() })
    .where(and(eq(partyRooms.code, row.code), eq(partyRooms.hostId, userId))).returning();
  return view(saved, userId);
}

/* Host only: switch the room to another game (lobby or after a game). Same
   room, same code, same players — the next game just waits for Start. */
export async function switchPartyGame(userId: string, code: string, game: PartyGame): Promise<PartyRoomView | { error: string }> {
  if (!PARTY_GAMES.includes(game)) return { error: "No such game." };
  const row = await load(code);
  if (!row) return { error: "No such room." };
  if (row.hostId !== userId) return { error: "Only the host can change the game." };
  const st = row.state as PartyState;
  const status = partyStatus(st, Date.now());
  if (status === "countdown" || status === "playing") return { error: "The game is on." };
  const players: Record<string, PartyPlayer> = {};
  for (const [id, p] of Object.entries(st.players)) players[id] = { ...p, done: 0 };
  const next: PartyState = { ...st, game, startAt: null, players, q: 0, qAt: 0, wins: [], waves: {} };
  const [saved] = await getDb().update(partyRooms).set({ state: next, updatedAt: new Date() })
    .where(and(eq(partyRooms.code, row.code), eq(partyRooms.hostId, userId))).returning();
  return view(saved, userId);
}

/* One answer. Tug / the races: your own next sum (idx = how many you've done) —
   the write lands only if you are still on it, so a double tap counts once.
   Buzzer: idx is the question number; the first right answer takes it. */
export async function answerPartyRoom(userId: string, code: string, idx: number, answer: number): Promise<PartyRoomView | { error: string }> {
  const found = await load(code);
  if (!found) return { error: "No such room." };
  const row = await settle(found);
  const st = row.state as PartyState;
  const me = st.players[userId];
  if (!me) return { error: "Not in this game." };
  const now = Date.now();
  if (partyStatus(st, now) !== "playing") return view(row, userId);
  const db = getDb();

  if (st.game === "buzz") {
    if (idx !== st.q || now < st.qAt) return view(row, userId);
    if (buzzQuestion(st.seed, idx).answer !== answer) return { error: "wrong" };
    await db.execute(raw`
      update party_rooms
         set state = jsonb_set(jsonb_set(jsonb_set(state,
               array['wins', ${String(idx)}::text], to_jsonb(${userId}::text), true),
               '{q}', to_jsonb(${idx + 1}::int)),
               '{qAt}', to_jsonb(${now + BUZZ_GAP_MS}::bigint)),
             updated_at = now()
       where code = ${row.code}::text and (state->>'q')::int = ${idx}::int and (state->>'round')::int = ${st.round}::int`);
  } else if (isTurfGame(st.game)) {
    /* idx = the tile. Its sum depends on its version, so the capture lands
       only if nobody repainted it first; then the follow-ups (steal / finale
       tallies, a gold splash, any line just completed) each land on their
       own guard, so two players finishing the same line cannot both score it. */
    const n = turfN(st), i = Math.floor(idx);
    if (i < 0 || i >= n * n || turfIsMine(st, i, userId) || turfLocked(st, i, now)) return view(row, userId);
    const v = turfVal(st, turfKey("v", i));
    if (turfQuestion(st, i, userId).answer !== answer) {
      if (turfOwnerSlot(st, i) >= 0) await db.execute(raw`
        update party_rooms
           set state = jsonb_set(state, array['waves', ${turfKey("l", i)}::text], to_jsonb(greatest(coalesce((state->'waves'->>${turfKey("l", i)}::text)::bigint, 0), ${now + TURF_SHIELD_MS}::bigint))),
               updated_at = now()
         where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int`);
      return { error: "wrong" };
    }
    const wasOwned = turfOwnerSlot(st, i) >= 0;
    const landed = await db.execute(raw`
      update party_rooms
         set state = jsonb_set(jsonb_set(jsonb_set(state,
               array['waves', ${turfKey("o", i)}::text], to_jsonb(${me.slot + 1}::int)),
               array['waves', ${turfKey("v", i)}::text], to_jsonb(${v + 1}::int)),
               array['players', ${userId}::text, 'done'], to_jsonb(${me.done + 1}::int)),
             updated_at = now()
       where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int
         and coalesce((state->'waves'->>${turfKey("v", i)}::text)::int, 0) = ${v}::int
       returning code`);
    if (landed.rows?.length) {
      if (wasOwned) await db.execute(bumpSql(row.code, st.round, turfPKey("k", userId), 1));
      if (turfFinaleOn(st, now)) await db.execute(bumpSql(row.code, st.round, turfPKey("f", userId), 1));
      const gold = turfGoldTiles(n).includes(i);
      if (gold) for (const t of turfNeighbours(n, i)) {
        if (turfIsMine(st, t, userId) || turfLocked(st, t, now)) continue;
        const tv = turfVal(st, turfKey("v", t));
        await db.execute(setWavesSql(row.code, st.round, [[turfKey("o", t), me.slot + 1], [turfKey("v", t), tv + 1]],
          raw`and coalesce((state->'waves'->>${turfKey("v", t)}::text)::int, 0) = ${tv}::int`));
      }
      /* lines: judged on the board as it is now, against the board before my tap */
      const after = await load(row.code);
      if (after) {
        const cur = after.state as PartyState;
        const touched = gold ? [i, ...turfNeighbours(n, i)] : [i];
        const seen = new Set<number>();
        for (const t of touched) for (const line of turfLinesThrough(n, t)) {
          if (seen.has(line.id)) continue;
          seen.add(line.id);
          if (!turfLineHeld(cur, line.tiles, userId) || turfLineHeld(st, line.tiles, userId)) continue;
          const locks: [string, number][] = line.tiles.map((t2) => [turfKey("l", t2), now + TURF_LOCK_MS]);
          const q = turfLineKey(cur, line.id, userId);
          /* first completion by this holder: lock + score, guarded on the line's flag */
          const scored = await db.execute(setWavesSql(row.code, st.round, [...locks, [q, 1]], raw`and (state->'waves'->>${q}::text) is null`));
          if (scored.rows?.length) await db.execute(bumpSql(row.code, st.round, turfPKey("n", userId), 1));
          else await db.execute(setWavesSql(row.code, st.round, locks));
        }
      }
    }
  } else if (st.game === "bingo") {
    /* idx = the card cell (0–8). It counts if its number has been called. */
    const cell = Math.floor(idx);
    if (cell < 0 || cell > 8 || (me.done & (1 << cell))) return view(row, userId);
    const value = bingoCard(st.seed, me.slot)[cell];
    const called = bingoCalls(st.seed).slice(0, bingoCalled(st, now)).map((c) => c.answer);
    if (!called.includes(value)) return { error: "wrong" };
    const mask = me.done | (1 << cell);
    await db.execute(raw`
      update party_rooms
         set state = jsonb_set(state, array['players', ${userId}::text, 'done'], to_jsonb(${mask}::int)),
             updated_at = now()
       where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int
         and (state->'players'->(${userId}::text)->>'done')::int = ${me.done}::int`);
    /* a full line: the first one to land takes BINGO */
    if (hasBingo(mask)) await db.execute(raw`
      update party_rooms
         set state = jsonb_set(state, '{wins}', jsonb_build_array(${userId}::text)), updated_at = now()
       where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int
         and (state->'wins'->0) is null
         and (state->'players'->(${userId}::text)->>'done')::int = ${mask}::int`);
  } else {
    if (me.done !== idx) return view(row, userId);
    if (myPartyQuestion(st.game, st.seed, me.slot, idx).answer !== answer) {
      /* tower: a slip earns a wrecking ball and ends the streak */
      if (st.game === "tower") {
        await db.execute(bumpSql(row.code, st.round, towerKey("w", userId), 1));
        await db.execute(raw`
          update party_rooms
             set state = jsonb_set(state, array['waves', ${towerKey("s", userId)}::text], to_jsonb(${me.done}::int)), updated_at = now()
           where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int`);
      }
      return { error: "wrong" };
    }
    const gain = st.game === "tower" ? towerGain(st, userId, now) : null;
    const landed = await db.execute(raw`
      update party_rooms
         set state = jsonb_set(state, array['players', ${userId}::text, 'done'], to_jsonb(${idx + 1}::int)),
             updated_at = now()
       where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int
         and (state->'players'->(${userId}::text)->>'done')::int = ${idx}::int
       returning code`);
    if (gain && landed.rows?.length) {
      if (gain.gold) await db.execute(bumpSql(row.code, st.round, towerKey("g", userId), 1));
      if (gain.boss) await db.execute(bumpSql(row.code, st.round, towerKey("x", userId), 1));
    }
    /* a race: the first to land the goal answer takes it */
    if (isRaceGame(st.game) && idx + 1 >= RACE_GOAL[st.game]) await db.execute(raw`
      update party_rooms
         set state = jsonb_set(state, '{wins}', jsonb_build_array(${userId}::text)), updated_at = now()
       where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int
         and (state->'wins'->0) is null
         and (state->'players'->(${userId}::text)->>'done')::int = ${idx + 1}::int`);
  }
  const fresh = await load(row.code);
  return fresh ? view(fresh, userId) : { error: "No such room." };
}

/* Sutra Tower: drop one of my wrecking balls on a rival. `targetKey` is the
   view key (p0, p1…) of the player to hit. The throw lands only while I still
   hold a ball, so two taps cannot spend one ball twice. */
export async function throwPartyRoom(userId: string, code: string, targetKey: string): Promise<PartyRoomView | { error: string }> {
  const row = await load(code);
  if (!row) return { error: "No such room." };
  const st = row.state as PartyState;
  if (st.game !== "tower" || !(userId in st.players)) return { error: "Not in this game." };
  if (partyStatus(st, Date.now()) !== "playing") return view(row, userId);
  const ids = Object.entries(st.players).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([id]) => id);
  const target = ids[Number(String(targetKey).replace(/^p/, ""))];
  if (!target || target === userId) return { error: "No such player." };
  if (towerPlayer(st, userId).balls <= 0) return view(row, userId);
  const thrown = towerVal(st, "b", userId);
  const spent = await getDb().execute(raw`
    update party_rooms
       set state = jsonb_set(state, array['waves', ${towerKey("b", userId)}::text], to_jsonb(${thrown + 1}::int)), updated_at = now()
     where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int
       and coalesce((state->'waves'->>${towerKey("b", userId)}::text)::int, 0) = ${thrown}::int
     returning code`);
  if (spent.rows?.length) await getDb().execute(bumpSql(row.code, st.round, towerKey("h", target), 1));
  const fresh = await load(row.code);
  return fresh ? view(fresh, userId) : { error: "No such room." };
}

/* Target Hunt: one attempt (its steps) for the round on now. Checked against
   the seeded puzzle, then appended to the room's attempts in one write; the
   clock, the first hit and the scores all follow from the attempts. */
export async function targetPartyRoom(userId: string, code: string, round: number, enc: string): Promise<PartyRoomView | { error: string }> {
  const row = await load(code);
  if (!row) return { error: "No such room." };
  const st = row.state as PartyState;
  if (st.game !== "target" || !(userId in st.players) || st.startAt === null) return { error: "Not in this game." };
  const now = Date.now();
  const info = targetInfo(st.seed, st.startAt, st.wins, now);
  if (info.over || info.phase !== "play" || info.r !== round) return view(row, userId);
  const steps = tDecode(String(enc ?? ""));
  if (!steps || !tRun(targetPuzzle(st.seed, round).nums, steps)) return { error: "wrong" };
  if (st.wins.filter((w) => w?.startsWith(`${round}|${userId}|`)).length >= TARGET_MAX_TRIES) return view(row, userId);
  await getDb().execute(raw`
    update party_rooms
       set state = jsonb_set(state, '{wins}', coalesce(state->'wins', '[]'::jsonb) || to_jsonb(${tAttemptStr(round, userId, now, steps)}::text)),
           updated_at = now()
     where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int`);
  const fresh = await load(row.code);
  return fresh ? view(fresh, userId) : { error: "No such room." };
}

/* Vault Crackers: a guess ("g", the number) or sharing one of my clues with
   the team ("s", the clue's index), for the vault on now. One append each;
   the clock, the cracks and the score all follow from the moves. */
export async function vaultPartyRoom(userId: string, code: string, round: number, kind: string, value: number): Promise<PartyRoomView | { error: string }> {
  const row = await load(code);
  if (!row) return { error: "No such room." };
  const st = row.state as PartyState;
  if (st.game !== "vault" || !(userId in st.players) || st.startAt === null) return { error: "Not in this game." };
  if ((kind !== "g" && kind !== "s") || !Number.isInteger(value) || value < 0 || value > 99_999) return { error: "wrong" };
  const now = Date.now();
  const info = vaultInfo(st.seed, st.startAt, st.wins, now);
  if (info.over || info.phase !== "play" || info.r !== round) return view(row, userId);
  if (kind === "g") {
    if (st.wins.filter((w) => w?.startsWith(`g|${round}|${userId}|`)).length >= VAULT_MAX_GUESSES) return view(row, userId);
  } else {
    const ids = Object.entries(st.players).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([id]) => id);
    const mine = vaultDeal(vaultPuzzle(st.seed, round).clues.length, ids.indexOf(userId), ids.length);
    if (!mine.includes(value)) return { error: "wrong" };
    if (info.rounds[round].shared.some((m) => m.v === value)) return view(row, userId);
  }
  await getDb().execute(raw`
    update party_rooms
       set state = jsonb_set(state, '{wins}', coalesce(state->'wins', '[]'::jsonb) || to_jsonb(${vaultMoveStr(kind, round, userId, now, value)}::text)),
           updated_at = now()
     where code = ${row.code}::text and (state->>'round')::int = ${st.round}::int`);
  const fresh = await load(row.code);
  return fresh ? view(fresh, userId) : { error: "No such room." };
}
