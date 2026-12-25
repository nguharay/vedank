"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Sprite } from "./Art";
import { Person } from "./Person";

/* ---------- "watch first" demos ----------
   The first few times a game is opened, a short scripted demo plays before
   it: a finger slowly taps (or drags) the right thing and the game reacts.
   Made for every age, so nothing hurries and nothing vanishes: the
   instructions stay on screen, the working is written out in large letters,
   and each example waits for a tap on "Next example". Every game has at least
   two. Everything is in px on a 300×260 stage. */

type L = [string, string];                       /* [en, ja] */
type Ctx = { hits: number; hit: boolean; win: boolean };
type Tile = { x: number; y: number; w: number; h: number; label: ReactNode | ((c: Ctx) => ReactNode); cls?: string; back?: boolean; show?: (c: Ctx) => boolean };
type Tap = number | { i: number; to: { x: number; y: number; w?: number; h?: number } };
type Example = {
  prompt?: L | string;
  promptAfter?: number;                          /* show the prompt once this many taps are done */
  solved?: string;                               /* what the prompt turns into once it is right */
  decor?: (c: Ctx) => ReactNode;
  tiles: Tile[];
  taps: Tap[];
  work?: (L | string)[];                         /* the working, line by line, in large letters */
  workAt?: number[];                             /* each line appears at this many taps; without it, all come before the first tap */
  tip?: L;                                       /* one more line under the instructions, for this example */
};
type Demo = { title: L; scene: string; caps: [L, L]; turn: L; ex: Example[] };

const SEEN_TIMES = 3;
const seenKey = (id: string) => `sutraSprint.demo.${id}`;
export function demoDue(id: string): boolean {
  if (!DEMOS[id]) return false;
  try { return Number(localStorage.getItem(seenKey(id)) || 0) < SEEN_TIMES; } catch { return false; }
}
export function hasDemo(id: string): boolean { return !!DEMOS[id]; }
export function markDemoSeen(id: string) {
  try { localStorage.setItem(seenKey(id), String(Number(localStorage.getItem(seenKey(id)) || 0) + 1)); } catch {}
}

/* words drawn inside a scene follow the player's language */
const Ja = createContext(false);
function Tx({ l }: { l: L }) { return <>{l[useContext(Ja) ? 1 : 0]}</>; }

/* layout helpers */
const row3 = (labels: ReactNode[], y = 196): Tile[] => labels.map((label, i) => ({ x: 14 + i * 94, y, w: 84, h: 48, label }));
const grid2 = (labels: ReactNode[], y0 = 66, back = false): Tile[] =>
  labels.map((label, i) => ({ x: 24 + (i % 2) * 132, y: y0 + Math.floor(i / 2) * 82, w: 120, h: 70, label, cls: "dm-card", back }));

/* seven-segment matchstick digits for the sprint demo */
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "4": "bcfg", "6": "acdefg", "8": "abcdefg", "9": "abcdfg" };
function Digit({ d, x, y, skip = "" }: { d: string; x: number; y: number; skip?: string }) {
  return (
    <span className="dm-digit" style={{ left: x, top: y }}>
      {SEG[d].split("").filter((s) => !skip.includes(s)).map((s) => <i key={s} className={`sg ${s}`} />)}
    </span>
  );
}

/* scene pieces that change with the example */
const runDecor = () => (<><span className="dm-ground" /><span className="dm-hero"><Sprite id="hero-run" /></span><span className="dm-rock-in"><Sprite id="rock" /></span></>);
const raceDecor = () => (<>
  <span className="dm-lane l1" /><span className="dm-lane l2" /><span className="dm-lane l3" /><span className="dm-goal">GOAL</span>
  <span className="dm-racer r1"><Sprite id="rk-turtle" /></span>
  <span className="dm-racer r2 me"><Sprite id="rk-hero" /></span>
  <span className="dm-racer r3"><Sprite id="rk-rabbit" /></span>
  <span className="dm-dash">💨</span>
</>);
const sushi = (seed: number, p1: string, p2: string, bills: string[], right: number): Example => ({
  prompt: `${p1} + ${p2} = ?`, promptAfter: 1, solved: `${p1} + ${p2} = ${bills[right]}`,
  decor: (c) => (<>
    <span className="dm-belt">{["s-salmon", "s-ebi", "s-toro", "s-tamago", "s-kappa", "s-salmon", "s-ebi"].map((f, i) => <Sprite key={i} id={f} />)}</span>
    <span className="dm-plate p1">{p1}</span><span className="dm-plate p2">{p2}</span>
    {!c.hits && <span className="dm-bubble">{"🙋"}</span>}
    {c.win && <span className="dm-heart">😊 ♥</span>}
  </>),
  tiles: [{ x: 30, y: 62, w: 76, h: 86, cls: "dm-who", label: (c) => <Person seed={seed} mood={c.win ? "happy" : "wait"} size={70} /> }, ...row3(bills)],
  taps: [0, right + 1],
});
const castle = (sum: string, answers: string[], right: number): Example => ({
  prompt: sum, solved: `${sum} = ${answers[right]}`,
  decor: () => (<><span className="dm-ground" /><span className="dm-keep"><Sprite id="castle-jp" /></span><span className="dm-mon"><Sprite id="m-oni" /><em>{sum}</em></span><span className="dm-arrow">➶</span><span className="dm-poof">💥</span></>),
  tiles: row3(answers), taps: [right],
});
const konbini = (seed: number, good: string, paid: string, price: string, change: string[], right: number): Example => ({
  prompt: `${paid} − ${price} = ?`, solved: `${paid} − ${price} = ${change[right]}`,
  decor: (c) => (<>
    <span className="dm-counter" />
    <span className="dm-who-fixed"><Person seed={seed} mood={c.win ? "happy" : "wait"} size={70} /></span>
    <span className="dm-say">{`${paid} 💴`}</span><span className="dm-good"><Sprite id={good} /></span><span className="dm-price">{price}</span>
  </>),
  tiles: row3(change), taps: [right],
});
/* a 2×2 crossword: four cells (one blank), its totals, and three keys */
const crossword = (cells: [string, string, string, string], blank: number, rows: [number, number], cols: [number, number], keys: string[], right: number): Example => ({
  decor: (c) => (<>
    <span className="dm-sum" style={{ left: 180, top: 52 }}>= {rows[0]}</span><span className="dm-sum" style={{ left: 180, top: 106 }}>= {rows[1]}</span>
    <span className="dm-sum" style={{ left: 86, top: 152 }}>{cols[0]}</span><span className="dm-sum" style={{ left: 140, top: 152 }}>{cols[1]}</span>
    {c.win && <span className="dm-ok">◯</span>}
  </>),
  tiles: [
    ...cells.map((v, i): Tile => ({
      x: 70 + (i % 2) * 54, y: 44 + Math.floor(i / 2) * 54, w: 46, h: 46,
      label: i === blank ? (c) => (c.hits >= 2 ? v : "?") : v, cls: i === blank ? "dm-cell blank" : "dm-cell",
    })),
    ...keys.map((k, i): Tile => ({ x: 20 + i * 60, y: 200, w: 52, h: 44, label: k, cls: "dm-key" })),
    { x: 200, y: 200, w: 82, h: 44, label: "Check", cls: "dm-key go" },
  ],
  taps: [blank, 4 + right, 7],
});
/* the note with the answer reaches the line just as its pad is tapped; the others trail behind */
const rhythm = (sum: string, notes: string[], right: number): Example => ({
  prompt: sum, solved: `${sum} = ${notes[right]}`,
  decor: () => (<>
    <span className="dm-line" />
    {notes.map((v, i) => <span key={i} className={`dm-note n${i} ${i === right ? "on" : `late${(i + 3 - right) % 3}`}`}>{v}</span>)}
    <span className="dm-perfect" style={{ left: 14 + right * 94 }}>PERFECT!</span>
  </>),
  tiles: [0, 1, 2].map((i) => ({ x: 14 + i * 94, y: 196, w: 84, h: 48, label: "", cls: `dm-pad p${i}` })), taps: [right],
});
const space = (sum: string, rocks: string[], right: number): Example => ({
  prompt: sum, solved: `${sum} = ${rocks[right]}`,
  decor: (c) => {
    const left = 55 + right * 92;
    return (<><span className={`dm-ship${c.hits > 0 ? " fire" : ""}`} style={{ left }}><Sprite id="rocket" /></span>{c.hits > 0 && <span className="dm-beam" style={{ left: left - 3 }} />}</>);
  },
  tiles: rocks.map((label, i) => ({ x: 22 + i * 92, y: 62 + (i % 2) * 22, w: 66, h: 66, label, cls: `dm-rock r${i}` })), taps: [right],
});
const river = (sum: string, pads: string[], right: number): Example => ({
  prompt: sum, solved: `${sum} = ${pads[right]}`,
  decor: (c) => <span className={`dm-frog${c.hits > 0 ? " hop" : ""}`} style={{ left: c.hits > 0 ? 56 + right * 94 : 150 }}><Sprite id="frog" /></span>,
  tiles: pads.map((label, i) => ({ x: 20 + i * 94, y: 112, w: 72, h: 52, label, cls: `dm-lily l${i}` })), taps: [right],
});
const pop = (sum: string, balloons: string[], right: number): Example => ({
  prompt: sum, solved: `${sum} = ${balloons[right]}`,
  tiles: balloons.map((label, i) => ({ x: 26 + i * 92, y: 70, w: 64, h: 80, label, cls: `dm-balloon b${i}` })), taps: [right],
});
const OPS = ["+", "−", "×", "÷"];
/* Target Hunt: five numbers (tiles 0 to 4), four signs (5 to 8), then the numbers made on the way */
const target = (goal: number, nums: number[], made: { v: number; slot: number; from: number; to: number }[], used: number[], taps: number[], work: string[], workAt: number[], tip: L): Example => ({
  prompt: `🏹 ${goal}`, solved: `🏹 ${goal} 🎯`, work, workAt, tip, taps,
  tiles: [
    ...nums.map((n, i): Tile => ({ x: 9 + i * 57, y: 62, w: 54, h: 46, label: String(n), cls: "dm-ans", show: (c) => c.hits < used[i] })),
    ...OPS.map((o, i): Tile => ({ x: 24 + i * 65, y: 122, w: 56, h: 40, label: o, cls: "dm-ans dm-op" })),
    ...made.map((m): Tile => ({ x: 9 + m.slot * 57, y: 62, w: 54, h: 46, label: String(m.v), cls: `dm-ans dm-made${m.v === goal ? " bull" : ""}`, show: (c) => c.hits >= m.from && c.hits < m.to })),
  ],
});
/* Vault Crackers: read the clues, work the digits out, type them, open */
const vault = (secret: string, clues: [L, L], work: L[], keys: string[], tip: L): Example => ({
  work, tip,
  decor: (c) => (<>
    <span className="dm-safe">{c.win ? "🔓" : "🔒"}{[0, 1].map((i) => <b key={i} className="mono">{c.hits > i ? secret[i] : "?"}</b>)}</span>
    <span className="dm-clues">{clues.map((l, i) => <span key={i}>🕵️ <Tx l={l} /></span>)}</span>
  </>),
  tiles: [
    ...keys.map((k, i): Tile => ({ x: 12 + i * 58, y: 208, w: 52, h: 42, label: k, cls: "dm-key" })),
    { x: 188, y: 208, w: 100, h: 42, label: "Open", cls: "dm-key go" },
  ],
  taps: [keys.indexOf(secret[0]), keys.indexOf(secret[1]), keys.length],
});

const DEMOS: Record<string, Demo> = {
  runner: {
    title: ["🏃 Math Runner", "🏃 計算ランナー"], scene: "dm-run",
    caps: [["👆 Tap the answer before the rock arrives", "👆 岩が来る前に答えをタップ"], ["🦘 Right = jump! Wrong = trip", "🦘 正解でジャンプ！まちがえるところぶ"]],
    turn: ["Tap the answer to jump every obstacle.", "答えをタップして、じゃまものをジャンプ！"],
    ex: [
      { prompt: "4 + 5", solved: "4 + 5 = 9", decor: runDecor, tiles: row3(["8", "9", "12"]), taps: [1] },
      { prompt: "6 × 2", solved: "6 × 2 = 12", decor: runDecor, tiles: row3(["12", "14", "8"]), taps: [0] },
    ],
  },
  race: {
    title: ["🏁 Math Race", "🏁 計算レース"], scene: "dm-race",
    caps: [["👆 Tap the right answer", "👆 正しい答えをタップ"], ["💨 Every right answer is a dash, beat them to GOAL!", "💨 正解でダッシュ！先にゴールしよう"]],
    turn: ["Answer fast to dash past your rivals.", "はやく答えて、ライバルをぬかそう！"],
    ex: [
      { prompt: "7 × 3", solved: "7 × 3 = 21", decor: raceDecor, tiles: row3(["21", "24", "18"]), taps: [0] },
      { prompt: "15 − 8", solved: "15 − 8 = 7", decor: raceDecor, tiles: row3(["9", "6", "7"]), taps: [2] },
    ],
  },
  sushi: {
    title: ["🍣 Sushi Shop", "🍣 おすし屋さん"], scene: "dm-sushi",
    caps: [["👆 Tap the customer with a raised hand, then the bill", "👆 手をあげたお客さん → お会計をタップ"], ["😊 Right bill = happy customer. 3 angry ones close the shop!", "😊 正解でにっこり。3人おこらせると閉店！"]],
    turn: ["Tap customers with a raised hand and add up their plates.", "手をあげたお客さんをタップして、お皿の合計を計算しよう。"],
    ex: [sushi(3, "¥110", "¥150", ["¥250", "¥260", "¥270"], 1), sushi(5, "¥99", "¥200", ["¥299", "¥289", "¥399"], 0)],
  },
  castle: {
    title: ["🏯 Castle Defense", "🏯 お城をまもれ！"], scene: "dm-castle",
    caps: [["👆 Answer the front monster's sum", "👆 先頭のモンスターの計算に答える"], ["🏹 Right answer fires an arrow!", "🏹 正解で矢が飛ぶ！"]],
    turn: ["Answer each monster's sum before it reaches the castle.", "モンスターがお城に着く前に答えよう！"],
    ex: [castle("8 + 6", ["14", "15", "12"], 0), castle("13 − 4", ["8", "11", "9"], 2)],
  },
  konbini: {
    title: ["🏪 Konbini Cashier", "🏪 コンビニのレジ"], scene: "dm-shop",
    caps: [["👆 Work out the change and tap it", "👆 おつりを計算してタップ"], ["⚡ Quick and right keeps customers happy", "⚡ はやく正しく！お客さんがよろこぶ"]],
    turn: ["Give every customer the right change, fast!", "お客さんにすばやく正しいおつりをわたそう！"],
    ex: [konbini(7, "k-karaage", "¥500", "¥320", ["¥180", "¥280", "¥220"], 0), konbini(4, "k-bento", "¥1,000", "¥640", ["¥460", "¥360", "¥340"], 1)],
  },
  crossword: {
    title: ["🧩 Number Crossword", "🧩 数字クロスワード"], scene: "dm-cross",
    caps: [["👆 Tap a blank, then pick a number", "👆 空いたマス → 数字をタップ"], ["⭕ Every row and column must add up", "⭕ たても横も合計があえばクリア"]],
    turn: ["Fill the blanks so every row and column adds up.", "たて・よこの合計があうようにマスをうめよう。"],
    ex: [
      { ...crossword(["3", "5", "2", "4"], 1, [8, 6], [5, 9], ["4", "5", "6"], 1), tip: ["💡 3 + ? = 8, so the blank is 5", "💡 3 + ? = 8 だから、空いたマスは 5"] },
      { ...crossword(["1", "7", "6", "3"], 2, [8, 9], [7, 10], ["4", "5", "6"], 2), tip: ["💡 ? + 3 = 9, so the blank is 6", "💡 ? + 3 = 9 だから、空いたマスは 6"] },
    ],
  },
  rhythm: {
    title: ["🎵 Rhythm Tap", "🎵 リズムタップ"], scene: "dm-rhythm",
    caps: [["👆 When the answer reaches the line, tap its lane", "👆 答えが線に来たら、そのレーンをタップ"], ["🎵 Right on the beat = Perfect!", "🎵 ぴったりでパーフェクト！"]],
    turn: ["Tap the lane of the right answer on the beat. Sound on!", "リズムにあわせて答えのレーンをタップ。音を出してね！"],
    ex: [rhythm("3 × 4", ["12", "9", "15"], 0), rhythm("9 + 8", ["16", "18", "17"], 2)],
  },
  space: {
    title: ["🚀 Space Blaster", "🚀 スペースシューター"], scene: "dm-space",
    caps: [["👆 Tap the rock with the answer", "👆 答えのいん石をタップ"], ["🛡️ Wrong taps cost a shield", "🛡️ まちがえるとシールドがへる"]],
    turn: ["Blast the rock with the answer before it reaches your ship.", "いん石が船にとどく前に、答えのいん石をうちおとそう！"],
    ex: [space("4 × 3", ["14", "12", "9"], 1), space("20 − 6", ["16", "13", "14"], 2)],
  },
  river: {
    title: ["🐸 River Hop", "🐸 かえるジャンプ"], scene: "dm-river",
    caps: [["👆 Tap the lily pad with the answer", "👆 答えのハスの葉をタップ"], ["🌊 Don't drift off the edge!", "🌊 はしまで流されないでね"]],
    turn: ["Hop on the right pads and cross the river.", "答えのハスの葉にジャンプして、川をわたろう！"],
    ex: [river("7 + 5", ["13", "12", "11"], 1), river("3 × 5", ["15", "8", "18"], 0)],
  },
  pop: {
    title: ["🎈 Number Pop", "🎈 かずの風船ポップ"], scene: "dm-sky",
    caps: [["👆 Pop the balloon that equals the sum", "👆 答えの風船をポップ"], ["🎈 Three misses and it's over", "🎈 3回ミスで終わり"]],
    turn: ["Pop the balloon with the answer before it floats away.", "風船が飛んでいく前に、答えの風船をポップ！"],
    ex: [pop("6 + 7", ["11", "13", "15"], 1), pop("18 ÷ 3", ["6", "9", "5"], 0)],
  },
  match: {
    title: ["🃏 Number Match", "🃏 ナンバーマッチ"], scene: "dm-table dm-blue",
    caps: [["👆 Tap a sum, then its answer", "👆 式 → その答えをタップ"], ["🃏 Pair them all!", "🃏 ぜんぶペアにしよう！"]],
    turn: ["Pair every sum with its answer.", "式と答えをペアにしよう。"],
    ex: [
      { tiles: grid2(["3 × 4", "10", "12", "5 + 5"]), taps: [0, 2, 3, 1], tip: ["💡 3 × 4 = 12 and 5 + 5 = 10", "💡 3 × 4 = 12、5 + 5 = 10"] },
      { tiles: grid2(["7 + 8", "20", "4 × 5", "15"]), taps: [0, 3, 2, 1], tip: ["💡 7 + 8 = 15 and 4 × 5 = 20", "💡 7 + 8 = 15、4 × 5 = 20"] },
    ],
  },
  memory: {
    title: ["🎴 Memory Pairs", "🎴 神経衰弱"], scene: "dm-table",
    caps: [["👆 Flip two cards: a sum and its answer", "👆 2まいめくって、式と答えを見つけよう"], ["🧠 Fewer turns = better score", "🧠 少ない回数ほどいいスコア"]],
    turn: ["Remember where each card is and find the pairs.", "カードの場所をおぼえて、ペアを見つけよう。"],
    ex: [
      { tiles: grid2(["6 × 2", "9", "12", "3 × 3"], 66, true), taps: [0, 2, 3, 1], tip: ["💡 6 × 2 = 12 and 3 × 3 = 9", "💡 6 × 2 = 12、3 × 3 = 9"] },
      { tiles: grid2(["10 − 3", "16", "8 × 2", "7"], 66, true), taps: [0, 3, 2, 1], tip: ["💡 10 − 3 = 7 and 8 × 2 = 16", "💡 10 − 3 = 7、8 × 2 = 16"] },
    ],
  },
  sprint: {
    title: ["🔥 Matchstick Sprint", "🔥 マッチ棒スプリント"], scene: "dm-sticks",
    caps: [["✋ Drag one matchstick to make it true", "✋ マッチ棒を1本動かして正しい式に"], ["✨ Now the equation is right!", "✨ これで正しい式になった！"]],
    turn: ["Move matchsticks to make each equation true, against the clock.", "マッチ棒を動かして式を正しく。タイムアタック！"],
    ex: [
      {
        decor: (c) => (<>
          <Digit d="8" x={22} y={82} skip="e" />
          <span className="dm-minus" style={{ left: 74, top: 104 }} />
          <Digit d="1" x={118} y={82} />
          <span className="dm-eq" style={{ left: 160, top: 98 }} /><span className="dm-eq" style={{ left: 160, top: 112 }} />
          <Digit d="1" x={196} y={82} /><Digit d="0" x={236} y={82} />
          {c.win && <span className="dm-ok">◯</span>}
        </>),
        tiles: [{ x: 22, y: 113, w: 6, h: 23, label: "", cls: "dm-stick" }],
        taps: [{ i: 0, to: { x: 86, y: 96 } }], work: ["9 + 1 = 10"], workAt: [1],
        tip: ["💡 8 becomes 9, and − becomes +", "💡 8 が 9 に、− が + になった"],
      },
      {
        decor: (c) => (<>
          <Digit d="6" x={34} y={82} skip="g" />
          <span className="dm-minus" style={{ left: 84, top: 108 }} /><span className="dm-plus-up" style={{ left: 96, top: 96 }} />
          <Digit d="4" x={130} y={82} />
          <span className="dm-eq" style={{ left: 178, top: 102 }} /><span className="dm-eq" style={{ left: 178, top: 116 }} />
          <Digit d="4" x={220} y={82} />
          {c.win && <span className="dm-ok">◯</span>}
        </>),
        tiles: [{ x: 38, y: 108, w: 24, h: 6, label: "", cls: "dm-stick" }],
        taps: [{ i: 0, to: { x: 60, y: 86, w: 6, h: 23 } }], work: ["0 + 4 = 4"], workAt: [1],
        tip: ["💡 The middle stick turns 6 into 0", "💡 まん中の1本で、6 が 0 になった"],
      },
    ],
  },
  digitsum: {
    title: ["9️⃣ Digit Sum", "9️⃣ 数字の合計"], scene: "dm-table",
    caps: [["➕ Add two digits at a time. If you get 2 digits, add those too", "➕ 2つずつたす。2けたになったら、その2つもたす"], ["👆 Tap the one digit that is left", "👆 さいごにのこった1けたをタップ"]],
    turn: ["Fold the digits down to one. Remember: 9 counts as 0.", "各位の数字をたして、一けたにしよう。9は0とおなじだよ。"],
    ex: [
      { prompt: "487 → ?", solved: "487 → 1", work: ["4 + 8 = 12 → 1 + 2 = 3", "3 + 7 = 10 → 1 + 0 = 1"], tiles: row3(["1", "10", "19"]), taps: [0] },
      { prompt: "547 → ?", solved: "547 → 7", work: ["5 + 4 = 9 → 0", "0 + 7 = 7"], tiles: row3(["9", "7", "16"]), taps: [1],
        tip: ["⭐ If the sum comes to 9, treat that 9 as 0", "⭐ たして9になったら、その9は0とみなす"] },
      { prompt: "194 → ?", solved: "194 → 5", work: ["1 9 4 → 9 = 0", "1 + 4 = 5"], tiles: row3(["14", "4", "5"]), taps: [2],
        tip: ["⭐ A 9 in the number is 0 too, so skip it", "⭐ 数の中の9も0とおなじ。とばしてOK"] },
    ],
  },
  target: {
    title: ["🏹 Target Hunt", "🏹 ねらいうち計算"], scene: "dm-table dm-blue",
    caps: [["👆 Tap a number, a sign, then another number", "👆 数 → 記号 → 数 の順にタップ"], ["🟡 The answer becomes a new number you can use", "🟡 答えが新しい数になって、また使えるよ"]],
    turn: ["Make the target, or get as close as you can. You don't have to use every number!", "ターゲットの数を作ろう。近い数でも点になるよ。ぜんぶの数を使わなくてもOK！"],
    ex: [
      target(110, [20, 5, 10, 3, 7], [{ v: 100, slot: 1, from: 3, to: 5 }, { v: 110, slot: 2, from: 5, to: 99 }], [3, 3, 5, 99, 99],
        [0, 7, 1, 5, 2], ["20 × 5 = 100", "100 + 10 = 110"], [3, 5], ["💡 First get near 110, then add what is missing", "💡 まず110に近い数を作って、たりない分をたそう"]),
      target(145, [25, 6, 8, 5, 3], [{ v: 150, slot: 1, from: 3, to: 5 }, { v: 145, slot: 3, from: 5, to: 99 }], [3, 3, 99, 5, 99],
        [0, 7, 1, 6, 3], ["25 × 6 = 150", "150 − 5 = 145"], [3, 5], ["💡 A little too big? Take the extra away", "💡 少し大きすぎたら、よぶんをひこう"]),
    ],
  },
  vault: {
    title: ["🔐 Vault Crackers", "🔐 金庫やぶり"], scene: "dm-vault",
    caps: [["🕵️ Read every clue. Only one number fits them all", "🕵️ ヒントをぜんぶ読もう。ぜんぶに合う数は1つだけ"], ["👆 Tap in the number, then Open", "👆 数字を入れて「あける」をタップ"]],
    turn: ["Use the clues to find the secret number. A wrong guess costs a few seconds.", "ヒントから暗証番号を見つけよう。まちがえると時間が少しへるよ。"],
    ex: [
      vault("52", [["Its first digit is 5.", "いちばん上の位は 5"], ["Its digits add up to 7.", "各位の数をたすと 7"]],
        [["First digit is 5 → 5 ?", "上の位は 5 → 5 ?"], ["5 + 2 = 7 → 52", "5 + 2 = 7 → 52"]], ["2", "5", "7"],
        ["💡 Start with the clue that gives you a digit", "💡 数字がわかるヒントから始めよう"]),
      vault("36", [["It is more than 30 and less than 40.", "30より大きく、40より小さい"], ["It divides exactly by 9.", "9でわり切れる"]],
        [["30 to 40 → 3 ?", "30〜40 → 3 ?"], ["9 × 4 = 36 → 36", "9 × 4 = 36 → 36"]], ["3", "6", "9"],
        ["💡 Use one clue to narrow it down, then check the other", "💡 1つのヒントでしぼって、もう1つでたしかめよう"]),
    ],
  },
};

const START = { x: 262, y: 300 };   /* just below the stage, so the finger slides in */
/* Unhurried on purpose. The scene CSS (rock, notes, monster) is timed so that
   it meets the first tap at READ_MS + MOVE_MS = 2.6s; change them together. */
const READ_MS = 1500;               /* time to read the question */
const MOVE_MS = 1100;               /* the finger glides in 1s, then presses */
const LINE_MS = 2200;               /* time to read one line of working */
const centre = (t: { x: number; y: number; w: number; h: number }) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });

export function GameDemo({ id, lang, onStart, onClose }: { id: string; lang: "en" | "ja"; onStart: () => void; onClose: () => void }) {
  const ja = lang === "ja";
  const d = DEMOS[id];
  const tx = (l: L | string) => (typeof l === "string" ? l : ja ? l[1] : l[0]);
  const [n, setN] = useState(0);                 /* which example */
  const [run, setRun] = useState(0);
  const [hits, setHits] = useState(0);
  const [lines, setLines] = useState(0);         /* lines of working on show */
  const [win, setWin] = useState(false);
  const [done, setDone] = useState(false);
  const [finger, setFinger] = useState({ ...START, press: false });
  const [moved, setMoved] = useState<Record<number, { x: number; y: number; w?: number; h?: number }>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const e = d?.ex[n];

  /* the script: show the working, then walk the finger to each tap target in turn */
  useEffect(() => {
    if (!e) return;
    const at = (ms: number, f: () => void) => timers.current.push(setTimeout(f, ms));
    let t = READ_MS;
    let react = 0;
    if (e.work && !e.workAt) e.work.forEach((_, k) => { at(t, () => setLines(k + 1)); t += LINE_MS; });
    e.taps.forEach((tap, k) => {
      const i = typeof tap === "number" ? tap : tap.i;
      const c = centre(e.tiles[i]);
      at(t, () => setFinger({ ...c, press: false }));
      t += MOVE_MS;
      at(t, () => {
        setFinger({ ...c, press: true }); setHits(k + 1);
      });
      react = t + 60;
      if (typeof tap !== "number") {
        /* a drag: hold, carry the tile across, let go once it has landed */
        const { to } = tap;
        const drop = centre({ w: e.tiles[i].w, h: e.tiles[i].h, ...to });
        at(t + 400, () => { setFinger({ ...drop, press: true }); setMoved((m) => ({ ...m, [i]: to })); });
        at(t + 1500, () => setFinger({ ...drop, press: false }));
        react = t + 1500;
        t += 1500;
      } else {
        at(t + 260, () => setFinger({ ...c, press: false }));
      }
      if (e.workAt) at(react, () => setLines(e.workAt!.filter((h) => h <= k + 1).length));
      /* a new line of working needs a moment to be read before the next tap */
      t += e.workAt?.includes(k + 1) ? 1700 : 600;
    });
    at(react, () => setWin(true));
    at(react + 1200, () => setDone(true));
    const list = timers.current;
    return () => { list.forEach(clearTimeout); timers.current = []; };
  }, [run, e]);

  if (!d || !e) return null;
  const hitSet = e.taps.map((tp) => (typeof tp === "number" ? tp : tp.i)).slice(0, hits);
  const last = n === d.ex.length - 1;

  function show(k: number) {
    setHits(0); setLines(0); setWin(false); setDone(false); setMoved({}); setFinger({ ...START, press: false });
    setN(k); setRun((r) => r + 1);
  }
  const ctx = (i: number): Ctx => ({ hits, hit: hitSet.includes(i), win });
  const showPrompt = e.prompt && hits >= (e.promptAfter ?? 0);

  return (
    <Ja.Provider value={ja}>
      <div className="dm-wrap" role="dialog" aria-modal="true" aria-label={tx(d.title)}>
        <div className="dm-box">
          <div className="dm-head">
            <b>{tx(d.title)}</b>
            <span>{ja ? "あそびかた" : "How to play"}</span>
            <button className="dm-x" onClick={onClose} aria-label={ja ? "とじる" : "Close"}>×</button>
          </div>
          <div key={run} className={`dm-stage ${d.scene}${win ? " win" : ""}`}>
            <span className="dm-count mono" aria-label={ja ? `れい ${n + 1}/${d.ex.length}` : `Example ${n + 1} of ${d.ex.length}`}>{n + 1}/{d.ex.length}</span>
            {showPrompt && <div className={`dm-prompt mono${win && e.solved ? " solved" : ""}`}>{win && e.solved ? e.solved : tx(e.prompt!)}</div>}
            {e.decor?.(ctx(-1))}
            {e.tiles.map((t, i) => {
              const c = ctx(i);
              if (t.show && !t.show(c)) return null;
              const pos = { ...t, ...moved[i] };
              const label = typeof t.label === "function" ? t.label(c) : t.label === "Check" && ja ? "チェック" : t.label === "Open" && ja ? "あける" : t.label;
              return (
                <span key={i} className={`dm-tile ${t.cls ?? "dm-ans"}${c.hit ? " hit" : ""}${t.back ? " back" : ""}${c.hit && win ? " good" : ""}`}
                  style={{ left: pos.x, top: pos.y, width: pos.w, height: pos.h }}>
                  {t.back ? <><i className="dm-front mono">{label}</i><i className="dm-rear">?</i></> : <i className="mono">{label}</i>}
                </span>
              );
            })}
            {e.work && lines > 0 && (
              <div className="dm-work mono">{e.work.slice(0, lines).map((l, i) => <span key={i}>{tx(l)}</span>)}</div>
            )}
            {!done && <span className={`dm-finger${finger.press ? " press" : ""}`} style={{ left: finger.x - 13, top: finger.y - 6 }} aria-hidden="true">👆</span>}
          </div>
          {/* the instructions stay the whole time */}
          <ul className="dm-caps">
            {d.caps.map((c, i) => <li key={i}>{tx(c)}</li>)}
            {e.tip && <li className="tip">{tx(e.tip)}</li>}
          </ul>
          {done && last && (
            <div className="dm-turn">
              <b>{ja ? "こんどは きみの番！" : "Your turn!"}</b>
              <p>{tx(d.turn)}</p>
              <button className="btn btn-primary" onClick={onStart}>{ja ? "ゲームをはじめる ▶" : "Start the real game ▶"}</button>
              <button className="btn btn-ghost" onClick={() => show(0)}>{ja ? "↺ もう一度見る" : "↺ Watch again"}</button>
            </div>
          )}
          {done && !last && (
            <div className="dm-turn">
              <button className="btn btn-primary" onClick={() => show(n + 1)}>{ja ? "つぎの れい ▶" : "Next example ▶"}</button>
              <button className="btn btn-ghost" onClick={() => show(n)}>{ja ? "↺ もう一度見る" : "↺ Watch again"}</button>
            </div>
          )}
          {!(done && last) && <button className="dm-skip" onClick={onStart}>{ja ? "スキップ ▶" : "Skip ▶"}</button>}
        </div>
      </div>
    </Ja.Provider>
  );
}
