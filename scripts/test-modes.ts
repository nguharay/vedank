/* the room modes and Slide Blocks */
import { SLIDE_MODES, SLIDE_PATTERNS, mixTray, slide, slideDone, slideLine, solvedTray } from "../src/lib/game/slide";
import { raceQuestion, type RoomLevel } from "../src/lib/game/minigames";
import { PARTY_GAMES, bingoInfo, buildPartyView, buzzMs, buzzQuestion, myPartyQuestion, turfQuestion, turfQuestionFor, partyStatus, type PartyState } from "../src/lib/game/party";
const fails = new Set<string>();
const ok = (l: string, c: boolean) => { if (!c) fails.add(l); };

/* every tray can be solved: right pieces, and a 4×4 / 3×3 permutation parity that allows it */
for (const m of SLIDE_MODES) for (const p of [null, ...SLIDE_PATTERNS[m.n]]) for (let k = 0; k < 40; k++) {
  const n = m.n, t = mixTray(n, m.mix, p);
  ok("a mixed tray holds every block once", [...t].sort((a, b) => a - b).join() === solvedTray(n).sort((a, b) => a - b).join());
  ok("a mixed tray is not already done", !slideDone(t, p));
  let inv = 0; const b = t.filter((x) => x);
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) if (b[i] > b[j]) inv++;
  const fromBottom = n - Math.floor(t.indexOf(0) / n);
  ok("a mixed tray can be solved", n === 3 ? inv % 2 === 0 : (inv + fromBottom) % 2 === 1);
}
for (const n of [3, 4] as const) for (const p of SLIDE_PATTERNS[n]) {
  ok(`${p.id} is ${n}×${n}`, p.rows.length === n && p.rows.every((r) => r.length === n && /^[.#qwas]+$/.test(r)));
  ok("the finished tray counts as done", slideDone(solvedTray(n), p));
}
ok("a finished number tray is done", slideDone(solvedTray(4), null));
ok("a block out of line does not move", slideLine(solvedTray(4), 4, 0).length === 0);
ok("a whole line moves at once", slide(solvedTray(4), 4, 12).slice(12).join() === "0,13,14,15");
ok("the gap does not move itself", slideLine(solvedTray(3), 3, 8).length === 0);

/* modes: no mode = normal, and a phone builds the same sum the server checks */
const st = (game: PartyState["game"], level?: RoomLevel): PartyState => ({ game, seed: 777, startAt: 1000, round: 1, q: 0, qAt: 1000, wins: [], waves: {}, level,
  players: { a: { name: "A", joinedAt: 1, slot: 11, team: 0, done: 0 }, b: { name: "B", joinedAt: 2, slot: 12, team: 1, done: 0 } } });
const size = (q: { prompt: string }) => Math.max(...(q.prompt.match(/\d+/g) ?? ["0"]).map(Number));
const avg = [0, 1, 2].map((lv) => { let s = 0; for (let seed = 1; seed <= 60; seed++) for (let i = 0; i < 12; i++) s += size(raceQuestion(seed, i, lv as RoomLevel)); return s / 720; });
ok("the sums get bigger mode by mode", avg[0] < avg[1] && avg[1] < avg[2]);
ok("a room without a mode asks the normal sums", raceQuestion(5, 9).prompt === raceQuestion(5, 9, 1).prompt);
ok("the buzzer is quicker mode by mode", buzzMs(0) > buzzMs(1) && buzzMs(1) > buzzMs(2));
ok("bingo ends sooner when hard", bingoInfo(st("bingo", 2), 1000 + 80_000).over && !bingoInfo(st("bingo", 0), 1000 + 120_000).over);
for (const g of PARTY_GAMES) for (const lv of [undefined, 0, 1, 2] as const) {
  const s = st(g, lv), v = buildPartyView(s, { code: "X", hostId: "a", viewerId: "a", now: 1500 });
  ok("the view carries the mode", v.level === (lv ?? 1));
  ok("a game starts in every mode", partyStatus(s, 1500) === "playing");
  if (g === "tug" || g === "tower" || g === "space" || g === "river") ok("same sum on phone and server", myPartyQuestion(v.game, v.seed, v.mySlot, 7, v.level).prompt === myPartyQuestion(s.game, s.seed, 11, 7, lv ?? 1).prompt);
  if (g === "turf") ok("same tile sum on phone and server", turfQuestionFor(v.seed, 7, 0, v.turf!.tiles[7].gold, false, v.level).prompt === turfQuestion(s, 7, "a").prompt);
  if (g === "buzz") ok("same buzzer sum", buzzQuestion(v.seed, 3, v.level).answer === buzzQuestion(777, 3, lv ?? 1).answer);
}
if (fails.size) { console.error("FAIL\n" + [...fails].join("\n")); process.exit(1); }
console.log("modes and slide blocks: ok", avg.map((x) => x.toFixed(1)).join(" < "));
