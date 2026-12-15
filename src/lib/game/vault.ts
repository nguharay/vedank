/* ---------- 🔐 Vault Crackers ----------
   A team game. Each vault is locked with a secret number, and its clues are
   dealt out: every phone sees only its own. No one can open it alone, so the
   team talks (or taps "Share" to show a clue to everyone) and works the
   number out together. Every clue is needed: the generator throws away any
   clue the others already cover.

   The clues are the book's tools: digit sums, the remainder after 9 (casting
   out nines), the 11 test, last-digit rules, and a few number puzzles.

   Anyone can type a guess. A wrong one costs the team VAULT_PENALTY_MS off
   the vault's clock. A cracked vault scores VAULT_BASE + the seconds left;
   the team shares one score.

   Playing alone, the clues arrive one at a time (two to start, then one
   every VAULT_DRIP_MS): a good detective guesses before the last one.

   Moves live in the room's `wins` list, one string per move:
     "g|round|playerId|time|guess"   a guess
     "s|round|playerId|time|clue"    a clue shared with everyone */

export const VAULT_ROUNDS = 5;
export const VAULT_MS = [75_000, 90_000, 105_000, 120_000, 120_000];
export const VAULT_REVEAL_MS = 8_000;
export const VAULT_PENALTY_MS = 8_000;
export const VAULT_BASE = 30;
export const VAULT_MAX_GUESSES = 15;      /* per player per vault */
export const VAULT_DRIP_MS = 8_000;
export const VAULT_DRIP_START = 2;
/* playing together: a clue nobody has shared opens for the whole team after
   VAULT_TEAM_OPEN_MS, then one more every VAULT_TEAM_EVERY_MS. A friend who
   wandered off (or never pressed Share) can no longer leave the vault
   unsolvable, which is what made a right-looking code come back wrong. */
export const VAULT_TEAM_OPEN_MS = 30_000;
export const VAULT_TEAM_EVERY_MS = 12_000;
export const vaultTeamOpen = (clues: number, start: number, now: number) =>
  now < start + VAULT_TEAM_OPEN_MS ? 0 : Math.min(clues, 1 + Math.floor((now - start - VAULT_TEAM_OPEN_MS) / VAULT_TEAM_EVERY_MS));

/* the secret's range, vault by vault */
const RANGES: [number, number][] = [[10, 99], [100, 999], [100, 999], [1000, 9999], [1000, 9999]];

export type VClue = { en: string; ja: string; test: (x: number) => boolean };
export type VPuzzle = { secret: number; clues: VClue[] };

const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const digits = (x: number) => String(x).split("").map(Number);
const dsum = (x: number) => digits(x).reduce((a, b) => a + b, 0);
const SQUARES2 = new Set([0, 1, 4, 9, 16, 25, 36, 49, 64, 81]);
const PLACE_EN = ["ones", "tens", "hundreds", "thousands"];
const PLACE_JA = ["一の位", "十の位", "百の位", "千の位"];

/* every true clue about n, for vault r */
function cluesFor(n: number, r: number, rand: () => number): VClue[] {
  const [lo, hi] = RANGES[r];
  const len = String(lo).length;
  const out: VClue[] = [];
  const add = (en: string, ja: string, test: (x: number) => boolean) => out.push({ en, ja, test });

  /* a window it sits in */
  const width = [40, 300, 300, 3000, 2000][r];
  const step = r === 0 ? 10 : r < 3 ? 100 : 1000;
  let a = Math.floor((n - rand() * width) / step) * step;
  a = Math.max(lo === 10 ? 10 : lo, a);
  let b = Math.min(hi + 1, a + width);
  if (n >= b) { b = Math.min(hi + 1, Math.ceil((n + 1) / step) * step); a = b - width; }
  if (b - a < hi - lo + 1) add(`It is more than ${a} and less than ${b}.`, `${a}より大きく、${b}より小さい`, (x) => x > a && x < b);

  /* above or below a round number */
  const mark = Math.round((lo + rand() * (hi - lo)) / step) * step;
  if (mark > lo && mark < hi && n !== mark) {
    if (n > mark) add(`It is more than ${mark}.`, `${mark}より大きい`, (x) => x > mark);
    else add(`It is less than ${mark}.`, `${mark}より小さい`, (x) => x < mark);
  }

  if (n % 2 === 0) add("It is even.", "偶数（2でわり切れる）", (x) => x % 2 === 0);
  else add("It is odd.", "奇数（2でわり切れない）", (x) => x % 2 === 1);

  const s = dsum(n);
  add(`Its digits add up to ${s}.`, `各位の数をたすと ${s}`, (x) => dsum(x) === s);

  const m9 = n % 9;
  if (r >= 1) {
    if (m9 === 0) add("It divides exactly by 9.", "9でわり切れる", (x) => x % 9 === 0);
    else add(`Divided by 9, it leaves ${m9}.`, `9でわると あまり ${m9}`, (x) => x % 9 === m9);
  }

  if (r >= 1) {
    const m11 = n % 11;
    if (m11 === 0) add("It divides exactly by 11.", "11でわり切れる", (x) => x % 11 === 0);
    else add("It does not divide by 11.", "11ではわり切れない", (x) => x % 11 !== 0);
  }

  for (const k of [[3, 5], [3, 4, 5, 6], [4, 6], [4, 5], [4, 6]][r]) {
    const m = n % k;
    if (m === 0) add(`It divides exactly by ${k}.`, `${k}でわり切れる`, (x) => x % k === 0);
    else add(`Divided by ${k}, it leaves ${m}.`, `${k}でわると あまり ${m}`, (x) => x % k === m);
  }

  /* place values */
  const d = digits(n);
  const place = (p: number) => Math.floor(n / 10 ** p) % 10;
  add(`Its ones digit is ${place(0)}.`, `一の位は ${place(0)}`, (x) => x % 10 === place(0));
  add(`Its first digit is ${d[0]}.`, `いちばん上の位は ${d[0]}`, (x) => String(x)[0] === String(d[0]));
  /* the middle places: one for a 3-digit secret, both for a 4-digit one */
  for (let p = 1; p < len - 1; p++) {
    const v = place(p);
    add(`Its ${PLACE_EN[p]} digit is ${v}.`, `${PLACE_JA[p]}は ${v}`, (x) => Math.floor(x / 10 ** p) % 10 === v);
  }

  /* digit puzzles */
  const t = place(1), o = place(0);
  if (t > o) add("Its tens digit is bigger than its ones digit.", "十の位は一の位より大きい", (x) => Math.floor(x / 10) % 10 > x % 10);
  else if (t < o) add("Its tens digit is smaller than its ones digit.", "十の位は一の位より小さい", (x) => Math.floor(x / 10) % 10 < x % 10);
  else add("Its tens and ones digits are the same.", "十の位と一の位は同じ数", (x) => Math.floor(x / 10) % 10 === x % 10);
  if (new Set(d).size === d.length) add("Its digits are all different.", "どの位の数もちがう", (x) => new Set(digits(x)).size === String(x).length);
  else add("One of its digits appears more than once.", "同じ数字が2回以上出てくる", (x) => new Set(digits(x)).size < String(x).length);
  if (r >= 1 && SQUARES2.has(n % 100)) add("Its last two digits make a square number (like 16 or 49).", "下2けたは平方数（16や49のような数）", (x) => SQUARES2.has(x % 100));
  const rev = Number(String(n).split("").reverse().join(""));
  if (rev === n) add("It reads the same backwards.", "反対から読んでも同じ数", (x) => String(x) === String(x).split("").reverse().join(""));
  else if (n % 10 !== 0) {
    if (rev > n) add("Written backwards, it gets bigger.", "数字を逆にならべると大きくなる", (x) => Number(String(x).split("").reverse().join("")) > x);
    else add("Written backwards, it gets smaller.", "数字を逆にならべると小さくなる", (x) => Number(String(x).split("").reverse().join("")) < x);
  }
  return out;
}

const cache = new Map<string, VPuzzle>();
/* vault r of a game: a secret and the clues that pin it down, every one needed */
export function vaultPuzzle(seed: number, r: number): VPuzzle {
  const key = `${seed}:${r}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const rand = rng((seed ^ Math.imul(r + 7, 2246822519)) >>> 0);
  const [lo, hi] = RANGES[r];
  const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const fits = (cl: VClue[]) => { let c = 0; for (const x of all) if (cl.every((k) => k.test(x)) && ++c > 1) return c; return c; };
  let made: VPuzzle | null = null;
  for (let tries = 0; tries < 80 && !made; tries++) {
    const n = lo + Math.floor(rand() * (hi - lo + 1));
    if (n % 10 === 0 && rand() < 0.8) continue;
    const pool = cluesFor(n, r, rand).filter((c) => c.test(n)).sort(() => rand() - 0.5);
    let cand = all;
    const chosen: VClue[] = [];
    for (const c of pool) {
      const next = cand.filter(c.test);
      if (next.length === cand.length) continue;
      /* no clue that does it all alone */
      if (chosen.length < 2 && next.length < 3) continue;
      chosen.push(c); cand = next;
      if (cand.length === 1) break;
    }
    if (cand.length !== 1 || cand[0] !== n) continue;
    /* drop any clue the others already cover */
    for (let i = chosen.length - 1; i >= 0; i--) {
      const without = chosen.filter((_, j) => j !== i);
      if (fits(without) === 1) chosen.splice(i, 1);
    }
    if (chosen.length < 3 || chosen.length > 6) continue;
    made = { secret: n, clues: chosen };
  }
  /* practically never: a plain set */
  made ??= (() => {
    const n = lo + 7;
    const text = (en: string, ja: string, test: (x: number) => boolean): VClue => ({ en, ja, test });
    return { secret: n, clues: [
      text(`It is more than ${lo} and less than ${lo + 10}.`, `${lo}より大きく、${lo + 10}より小さい`, (x) => x > lo && x < lo + 10),
      text("It is odd.", "奇数（2でわり切れない）", (x) => x % 2 === 1),
      text(`Its ones digit is 7.`, "一の位は 7", (x) => x % 10 === 7),
    ] };
  })();
  if (cache.size > 200) cache.clear();
  cache.set(key, made);
  return made;
}

/* which clues player j of n holds (dealt in turn; a big room shares them) */
export function vaultDeal(clues: number, j: number, n: number): number[] {
  if (n <= 1) return Array.from({ length: clues }, (_, i) => i);
  if (n >= clues) return [j % clues];
  return Array.from({ length: clues }, (_, i) => i).filter((i) => i % n === j);
}

/* ---- the moves, the clock and the score ---- */
export type VMove = { kind: "g" | "s"; r: number; id: string; t: number; v: number };
export function vaultMoves(wins: (string | null)[]): VMove[] {
  const out: VMove[] = [];
  for (const w of wins) {
    if (!w) continue;
    const [k, rs, id, ts, vs] = w.split("|");
    const r = Number(rs), t = Number(ts), v = Number(vs);
    if ((k !== "g" && k !== "s") || !(r >= 0 && r < VAULT_ROUNDS) || !id || !Number.isFinite(t) || !Number.isInteger(v)) continue;
    out.push({ kind: k, r, id, t, v });
  }
  return out;
}
export const vaultMoveStr = (kind: "g" | "s", r: number, id: string, t: number, v: number) => `${kind}|${r}|${id}|${Math.round(t)}|${v}`;

export type VaultRound = { cracked: boolean; by: string | null; at: number; pts: number; wrong: VMove[]; shared: VMove[] };
export type VaultInfo = {
  r: number; phase: "play" | "reveal"; over: boolean;
  start: number; endsAt: number; nextAt: number;
  rounds: VaultRound[]; total: number;
};

export function vaultInfo(seed: number, startAt: number, wins: (string | null)[], now: number): VaultInfo {
  const moves = vaultMoves(wins).sort((a, b) => a.t - b.t);
  const rounds: VaultRound[] = [];
  let total = 0, start = startAt;
  for (let r = 0; r < VAULT_ROUNDS; r++) {
    const secret = vaultPuzzle(seed, r).secret;
    let deadline = start + VAULT_MS[r];
    const wrong: VMove[] = [];
    let crack: VMove | null = null;
    for (const m of moves) {
      if (m.r !== r || m.kind !== "g" || m.t < start) continue;
      if (m.t > deadline) break;
      if (m.v === secret) { crack = m; break; }
      wrong.push(m);
      deadline = Math.max(m.t, deadline - VAULT_PENALTY_MS);   /* never ends before the guess that cost it */
    }
    const endsAt = crack ? crack.t : deadline;
    const shared = moves.filter((m) => m.kind === "s" && m.r === r && m.t >= start && m.t <= endsAt);
    const pts = crack ? VAULT_BASE + Math.max(0, Math.ceil((deadline - crack.t) / 1000)) : 0;
    total += pts;
    rounds.push({ cracked: !!crack, by: crack?.id ?? null, at: endsAt, pts, wrong, shared });
    const nextAt = endsAt + VAULT_REVEAL_MS;
    if (now < endsAt) return { r, phase: "play", over: false, start, endsAt, nextAt, rounds, total };
    if (now < nextAt || r === VAULT_ROUNDS - 1) return { r, phase: "reveal", over: now >= nextAt, start, endsAt, nextAt, rounds, total };
    start = nextAt;
  }
  return { r: VAULT_ROUNDS - 1, phase: "reveal", over: true, start, endsAt: start, nextAt: start, rounds, total };
}

/* playing alone: how many clues are out by now */
export const vaultDripped = (clues: number, start: number, now: number, dripMs = VAULT_DRIP_MS) =>
  Math.min(clues, VAULT_DRIP_START + Math.max(0, Math.floor((now - start) / dripMs)));
