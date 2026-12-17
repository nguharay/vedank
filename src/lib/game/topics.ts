export type Difficulty = "easy" | "medium" | "hard";
export type Lang = "en" | "ja";

/* A picture shown with the question in a lesson's stages. The prompt still has
   to stand on its own, because Blitz, daily and races show only the text. */
export type QuestionVisual =
  | { kind: "circle"; t: number; k: number }
  | { kind: "square"; cell?: [number, number]; key?: boolean };
/* "Is this answer correct?" questions (Verify with Digit Sum). The stage shows
   `prompt = right` or `prompt = wrong` at random and the player judges it; the
   why lines explain the digit-sum check afterwards, [en, ja]. */
export type VerifyQ = { right: string; wrong: string; whyRight: [string, string]; whyWrong: [string, string] };
/* "Draw the design" questions (Digit Sum in a Circle): tap the 9-Point Circle
   in the order of the table's digit sums. The answer is the table. */
/* draw: the player makes the design (pp.205–209) — the table's digit sums on
   the 9-Point Circle, or the cells of one digit in the Digit-Sum Square. With
   `hint` the products are shown; without it they are worked out in the head. */
export type Problem = { prompt: string; answer: number; visual?: QuestionVisual; verify?: VerifyQ; draw?: { t: number; shape?: "circle" | "square"; hint?: boolean } };

export type ExStep = [string, string];

export type Topic = {
  id: string;
  icon: string;
  grad: [string, string];
  illus: "numberline" | "grid" | "ladder" | "squaregrid" | "loop";
  /* design lessons: gen(diff, stage) returns a draw task; one per stage */
  draws?: true;
  title: string;
  titleJa: string;
  sutraSa: string;
  sutraEn: string;
  sutraEnJa: string;
  blurb: string;
  blurbJa: string;
  /* The book's "Pattern:" box — when to use the method. */
  pattern?: string;
  patternJa?: string;
  /* The method box heading when the book uses another word (e.g. "When to use", "Procedure"). */
  methodTitle?: string;
  methodTitleJa?: string;
  steps: string[];
  stepsJa: string[];
  example: () => Record<string, number | string>;
  exSteps: (ex: Record<string, number | string>, lang: Lang) => ExStep[];
  /* `stage` (1–5) is passed by the stage map, for topics whose stages each
     practise a different operation. Blitz, daily and races leave it out. */
  gen: (diff: Difficulty, stage?: number) => Problem;
  /* The book prints a second worked example on most lesson pages. Optional,
     because a handful of pages show only one. */
  example2?: () => Record<string, number | string>;
  /* The bilingual line the book's mascot says in a speech bubble on that page.
     Only some pages carry one, so it is optional. */
  tip?: string;
  tipJa?: string;
};

function ri(a: number, b: number) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}
function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/* The tables still to draw in the design lessons, and the last one drawn: a
   shuffled bag, so nothing repeats until every table has come up. */
function bagPick(bag: number[], all: number[], last: { t: number }) {
  if (!bag.length) {
    bag.push(...shuffle([...all]));
    if (bag[0] === last.t) bag.push(bag.shift()!);
  }
  const t = bag.shift()!;
  last.t = t;
  return t;
}
const circleBag: number[] = [], circleLast = { t: 0 };
const squareBag: number[] = [], squareLast = { t: 0 };
function pad2(n: number) {
  return (n < 10 ? "0" : "") + n;
}
function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

export const TOPICS: Topic[] = [
  {
    id: "add9",
    icon: "➕",
    grad: ["#FF7A45", "#FF3D77"],
    illus: "numberline",
    title: "Adding 9‑Ending Numbers",
    titleJa: "9で終わる数の足し算",
    sutraSa: "Ekadhikena Pūrvena",
    sutraEn: "One More than the One Before",
    sutraEnJa: "前の数より1つ多く",
    blurb: "One More than the One Before → tens place. One Less than the One Before → units place.",
    blurbJa: "一つ前より1多い → 十の位。一つ前より1少ない → 一の位。",
    steps: [
      "A number ending in 9 is one less than the next multiple of ten.",
      "One More than the One Before → add 1 extra to the tens place of the other number.",
      "One Less than the One Before → subtract 1 from the units place of the other number.",
      "Put the new tens and units together. That's the answer.",
    ],
    stepsJa: [
      "9で終わる数は、次の10の倍数より1小さい数です。",
      "「一つ前より1多い」――もう一方の数の十の位に1を足します。",
      "「一つ前より1少ない」――もう一方の数の一の位から1を引きます。",
      "新しい十の位と一の位を組み合わせると答えになります。",
    ],
    example: () => ({ a: 36, b: 9 }),
    example2: () => ({ a: 47, b: 39 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number;
      const aT = Math.floor(a / 10), bT = Math.floor(b / 10), aU = a % 10;
      if (lang === "ja")
        return [
          [`${a} + ${b}`, "="],
          [`十の位: ${aT} + ${bT} + 1`, `= ${aT + bT + 1}`],
          [`一の位: ${aU} − 1`, `= ${aU - 1}  →  ${a + b}`],
        ];
      return [
        [`${a} + ${b}`, "="],
        [`tens: ${aT} + ${bT} + 1`, `= ${aT + bT + 1}`],
        [`units: ${aU} − 1`, `= ${aU - 1}  →  ${a + b}`],
      ];
    },
    gen: (diff) => {
      const b =
        10 *
          ri(
            diff === "easy" ? 1 : diff === "medium" ? 1 : 3,
            diff === "easy" ? 8 : diff === "medium" ? 19 : 79
          ) +
        9;
      const a = diff === "easy" ? ri(10, 89) : diff === "medium" ? ri(10, 299) : ri(100, 899);
      const swap = Math.random() < 0.35;
      return { prompt: swap ? `${b} + ${a}` : `${a} + ${b}`, answer: a + b };
    },
  },
  {
    id: "sub9",
    icon: "➖",
    grad: ["#7C5CFC", "#B26CFF"],
    illus: "numberline",
    title: "Subtracting 9‑Ending Numbers",
    titleJa: "9で終わる数の引き算",
    sutraSa: "Ekanyūnena Pūrvena",
    sutraEn: "One More than the One Before",
    sutraEnJa: "前の数より1つ多く",
    blurb: "One Less than the One Before → tens place. One More than the One Before → units place.",
    blurbJa: "一つ前より1少ない → 十の位。一つ前より1多い → 一の位。",
    steps: [
      "A number ending in 9 is one less than the next multiple of ten.",
      "One Less than the One Before → subtract 1 extra from the tens place of the number you're subtracting from.",
      "One More than the One Before → add 1 to the units place of that number.",
      "Put the new tens and units together. That's the answer.",
    ],
    stepsJa: [
      "9で終わる数は、次の10の倍数より1小さい数です。",
      "「一つ前より1少ない」――引かれる数の十の位から1を引きます。",
      "「一つ前より1多い」――引かれる数の一の位に1を足します。",
      "新しい十の位と一の位を組み合わせると答えになります。",
    ],
    example: () => ({ a: 36, b: 9 }),
    example2: () => ({ a: 68, b: 29 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number;
      const aT = Math.floor(a / 10), bT = Math.floor(b / 10), aU = a % 10;
      if (lang === "ja")
        return [
          [`${a} − ${b}`, "="],
          [`十の位: ${aT} − ${bT} − 1`, `= ${aT - bT - 1}`],
          [`一の位: ${aU} + 1`, `= ${aU + 1}  →  ${a - b}`],
        ];
      return [
        [`${a} − ${b}`, "="],
        [`tens: ${aT} − ${bT} − 1`, `= ${aT - bT - 1}`],
        [`units: ${aU} + 1`, `= ${aU + 1}  →  ${a - b}`],
      ];
    },
    gen: (diff) => {
      const lo = diff === "easy" ? 30 : diff === "medium" ? 100 : 400;
      const hi = diff === "easy" ? 99 : diff === "medium" ? 399 : 999;
      let b = 10 * ri(1, Math.floor((hi - 9) / 10) - 1) + 9;
      if (b < 19) b = 19;
      const a = ri(Math.max(lo, b + 5), hi);
      return { prompt: `${a} − ${b}`, answer: a - b };
    },
  },
  {
    id: "add8sub8",
    icon: "±",
    grad: ["#12B8A6", "#34D6C9"],
    illus: "numberline",
    title: "±8‑Ending Numbers",
    titleJa: "±8で終わる数",
    sutraSa: "Ekadhikena, extended",
    sutraEn: "1 More · 2 Less",
    sutraEnJa: "1つ多く・2つ少なく",
    blurb: "1 More, 2 Less when adding; 1 Less, 2 More when subtracting: the shortcut for numbers ending in 8.",
    blurbJa: "足すときは十の位+1・一の位−2、引くときは十の位−1・一の位+2――8で終わる数の近道。",
    steps: [
      "A number ending in 8 is two less than the next ten.",
      "Adding: 1 More in the tens place, 2 Less in the units place.",
      "Subtracting: 1 Less in the tens place, 2 More in the units place.",
      "Put the new tens and units together. That's the answer.",
    ],
    stepsJa: [
      "8で終わる数は、次の10より2小さい数です。",
      "足し算：十の位に1多く、一の位に2少なく。",
      "引き算：十の位に1少なく、一の位に2多く。",
      "新しい十の位と一の位を組み合わせると答えになります。",
    ],
    example: () => ({ a: 73, b: 8, op: "+" }),
    example2: () => ({ a: 57, b: 28, op: "+" }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number, op = ex.op as string;
      const aT = Math.floor(a / 10), bT = Math.floor(b / 10), aU = a % 10;
      if (op === "+") {
        if (lang === "ja")
          return [
            [`${a} + ${b}`, "="],
            [`十の位: ${aT} + ${bT} + 1`, `= ${aT + bT + 1}`],
            [`一の位: ${aU} − 2`, `= ${aU - 2}  →  ${a + b}`],
          ];
        return [
          [`${a} + ${b}`, "="],
          [`tens: ${aT} + ${bT} + 1`, `= ${aT + bT + 1}`],
          [`units: ${aU} − 2`, `= ${aU - 2}  →  ${a + b}`],
        ];
      }
      if (lang === "ja")
        return [
          [`${a} − ${b}`, "="],
          [`十の位: ${aT} − ${bT} − 1`, `= ${aT - bT - 1}`],
          [`一の位: ${aU} + 2`, `= ${aU + 2}  →  ${a - b}`],
        ];
      return [
        [`${a} − ${b}`, "="],
        [`tens: ${aT} − ${bT} − 1`, `= ${aT - bT - 1}`],
        [`units: ${aU} + 2`, `= ${aU + 2}  →  ${a - b}`],
      ];
    },
    gen: (diff) => {
      const op = Math.random() < 0.5 ? "+" : "-";
      const lo = diff === "easy" ? 20 : diff === "medium" ? 100 : 400;
      const hi = diff === "easy" ? 99 : diff === "medium" ? 399 : 999;
      let b = 10 * ri(1, Math.floor((hi - 8) / 10) - 1) + 8;
      if (b < 18) b = 18;
      const a = op === "+" ? ri(lo, hi) : ri(Math.max(lo, b + 5), hi);
      return { prompt: `${a} ${op} ${b}`, answer: op === "+" ? a + b : a - b };
    },
  },
  {
    id: "mult11",
    icon: "✕",
    grad: ["#3E7BFA", "#6C4CF5"],
    illus: "grid",
    title: "Multiplying by 11",
    titleJa: "11をかける",
    sutraSa: "Corollary · Ekadhikena",
    sutraEn: "The Method (Proportionately)",
    sutraEnJa: "比例のきまり",
    blurb: "Write the outer digits; insert the sum of adjacent digits between them. If a sum is 10 or more, carry 1 to the digit on its left.",
    blurbJa: "外側の数字を書き、隣り合う数字の合計を間に入れます。合計が10以上なら、左の桁に1繰り上げます。",
    steps: [
      "Write the first digit of the number.",
      "Write the sum of the two digits next to it (this is the middle digit).",
      "Write the last digit.",
      "If the middle sum is 10 or more, carry the 1 into the first digit.",
    ],
    stepsJa: [
      "数の最初の桁を書く。",
      "2つの桁の合計を隣に書く（これが真ん中の桁）。",
      "最後の桁を書く。",
      "真ん中の合計が10以上なら、1を最初の桁に繰り上げる。",
    ],
    example: () => ({ n: 34 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number;
      const d = String(n).split("").map(Number);
      const sums = d.slice(1).map((x, i) => `${d[i]}+${x}=${d[i] + x}`);
      const ja = lang === "ja";
      return [
        [`${n} × 11`, "="],
        [ja ? "外側の数字" : "outer digits", `${d[0]} … ${d[d.length - 1]}`],
        [ja ? "となり同士をたす" : "add neighbours", sums.join(",  ")],
        [ja ? "繰り上げて並べる" : "carry and write", `${n * 11}`],
      ];
    },
    example2: () => ({ n: 825 }),
    tip: "Just add neighbours!",
    tipJa: "となりの数を たすだけ！",
    gen: (diff) => {
      let n: number;
      if (diff === "easy") {
        do {
          n = ri(10, 89);
        } while (Math.floor(n / 10) + (n % 10) >= 10);
      } else if (diff === "medium") {
        n = ri(10, 99);
      } else {
        n = ri(100, 998);
      }
      return { prompt: `${n} × 11`, answer: n * 11 };
    },
  },
  {
    id: "specialMult1",
    icon: "⚡",
    grad: ["#E63A8C", "#FF7AAE"],
    illus: "grid",
    title: "Units Sum 10 and Tens is Same",
    titleJa: "一の位の和が10・十の位が同じ",
    sutraSa: "Corollary · Ůrdhva-Tiryagbhyām",
    sutraEn: "Units sum 10 and Tens is same",
    sutraEnJa: "単位の和が10・十の位は同じ",
    blurb: "Step 1: 10's digit × the next number → first part. Step 2: units × units → second part (2 digits).",
    blurbJa: "手順1：十の位 ×（次の数）→ 最初の部分。手順2：一の位 × 一の位 → 2番目の部分（2桁）。",
    pattern: "The units digits sum to 10, and the tens digits are same.",
    patternJa: "一の位の和が10で、十の位が同じ。",
    steps: [
      "Check: same tens digit, and units add to 10.",
      "Multiply the tens digit by (itself + 1).",
      "Multiply the two units digits (pad to 2 digits if needed).",
      "Place the second result right after the first. That's your answer.",
    ],
    stepsJa: [
      "確認：十の位が同じで、一の位の合計が10であること。",
      "十の位の数に（自分＋1）をかける。",
      "2つの一の位をかける（2桁になるよう0を足す）。",
      "2つの結果を並べる――それが答え。",
    ],
    example: () => ({ t: 7, u1: 4, u2: 6 }),
    example2: () => ({ t: 10, u1: 3, u2: 7 }),
    exSteps: (ex, lang) => {
      const t = ex.t as number, u1 = ex.u1 as number, u2 = ex.u2 as number;
      const a = 10 * t + u1, b = 10 * t + u2;
      if (lang === "ja")
        return [
          [`${a} × ${b}`, "="],
          [`十の位 ${t} × (${t}+1)`, `= ${t * (t + 1)}`],
          [`一の位 ${u1} × ${u2}`, `= ${pad2(u1 * u2)}`],
          ["組み合わせる", `${t * (t + 1)}${pad2(u1 * u2)}  →  ${a * b}`],
        ];
      return [
        [`${a} × ${b}`, "="],
        [`tens ${t} × (${t}+1)`, `= ${t * (t + 1)}`],
        [`units ${u1} × ${u2}`, `= ${pad2(u1 * u2)}`],
        ["combine", `${t * (t + 1)}${pad2(u1 * u2)}  →  ${a * b}`],
      ];
    },
    gen: (diff) => {
      const t = diff === "easy" ? ri(1, 9) : diff === "medium" ? ri(1, 12) : ri(10, 15);
      const u1 = ri(1, 9);
      const u2 = 10 - u1;
      const a = 10 * t + u1, b = 10 * t + u2;
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
  },
  {
    id: "specialMult2",
    icon: "⚡",
    grad: ["#FFB020", "#FF7A1A"],
    illus: "grid",
    title: "Tens Sum 10 and Units is Same",
    titleJa: "十の位の和が10・一の位が同じ",
    sutraSa: "Corollary · Ůrdhva-Tiryagbhyām",
    sutraEn: "Tens sum 10 and Units is same",
    sutraEnJa: "十の位の和が10・単位は同じ",
    blurb: "Step 1: (10's × 10's) + the shared units digit → first part. Step 2: units × units → second part (2 digits).",
    blurbJa: "手順1：（十の位×十の位）＋共通の一の位 → 最初の部分。手順2：一の位×一の位 → 2番目の部分（2桁）。",
    pattern: "The tens digits sum to 10, and the units digits are same.",
    patternJa: "十の位の和が10で、一の位が同じ。",
    steps: [
      "Check: same units digit, and tens add to 10.",
      "Multiply the two tens digits and add the shared unit.",
      "Square the shared units digit (pad to 2 digits if needed).",
      "Place the second result right after the first.",
    ],
    stepsJa: [
      "確認：一の位が同じで、十の位の合計が10であること。",
      "2つの十の位をかけて、共通の一の位を足す。",
      "共通の一の位を2乗する（2桁になるよう0を足す）。",
      "2つの結果を並べる。",
    ],
    example: () => ({ t1: 3, t2: 7, u: 4 }),
    example2: () => ({ t1: 2, t2: 8, u: 7 }),
    exSteps: (ex, lang) => {
      const t1 = ex.t1 as number, t2 = ex.t2 as number, u = ex.u as number;
      const a = 10 * t1 + u, b = 10 * t2 + u;
      if (lang === "ja")
        return [
          [`${a} × ${b}`, "="],
          [`十の位 ${t1}×${t2} + ${u}`, `= ${t1 * t2 + u}`],
          [`一の位 ${u}×${u}`, `= ${pad2(u * u)}`],
          ["組み合わせる", `${t1 * t2 + u}${pad2(u * u)}  →  ${a * b}`],
        ];
      return [
        [`${a} × ${b}`, "="],
        [`tens ${t1}×${t2} + ${u}`, `= ${t1 * t2 + u}`],
        [`units ${u}×${u}`, `= ${pad2(u * u)}`],
        ["combine", `${t1 * t2 + u}${pad2(u * u)}  →  ${a * b}`],
      ];
    },
    gen: () => {
      const u = ri(1, 9);
      const t1 = ri(1, 9), t2 = 10 - t1;
      const a = 10 * t1 + u, b = 10 * t2 + u;
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
  },
  {
    id: "mult1x",
    icon: "✕",
    grad: ["#17B978", "#79E6A9"],
    illus: "grid",
    title: "Multiplying 2-digit Numbers Starting with 1",
    titleJa: "1で始まる2桁どうしのかけ算",
    sutraSa: "Corollary · Ůrdhva-Tiryagbhyām",
    sutraEn: "12 to 19 – both start with 1",
    sutraEnJa: "12〜19・どちらも1で始まる",
    blurb: "Step 1: multiply the units digits; write units, carry the tens. Step 2: (first number + units of the second) + carry → left part.",
    blurbJa: "手順1：一の位どうしをかけ、一の位を書いて十の位は繰り上げる。手順2：（最初の数＋2番目の数の一の位）＋繰り上げ → 左の部分。",
    pattern: "12 to 19: both numbers start with 1.",
    patternJa: "12〜19 ―― どちらの数も1で始まる。",
    steps: [
      'Take the two "extra" digits past 10 (e.g. 14 → 4).',
      "Add 100 (10×10) as the base.",
      "Add 10 × (sum of the two extra digits).",
      "Add the product of the two extra digits.",
    ],
    stepsJa: [
      "10を超えた「余りの数字」を取り出す（例 14 → 4）。",
      "基準の100（10×10）を足す。",
      "10 ×（2つの余りの合計）を足す。",
      "2つの余りの積を足す。",
    ],
    example: () => ({ x: 4, y: 2 }),
    example2: () => ({ x: 9, y: 6 }),
    exSteps: (ex, lang) => {
      const x = ex.x as number, y = ex.y as number;
      const a = 10 + x, b = 10 + y;
      const unitsProd = x * y;
      const lastDigit = unitsProd % 10;
      const carry = Math.floor(unitsProd / 10);
      const rest = a + y + carry;
      if (lang === "ja")
        return [
          [`${a} × ${b}`, "="],
          [`一の位 ${x} × ${y}`, `= ${unitsProd}（${lastDigit}を書き${carry}を繰り上げ）`],
          [`${a} + ${y} + 繰り上げ${carry}`, `= ${rest}`],
          ["組み合わせる", `${rest}${lastDigit}  →  ${a * b}`],
        ];
      return [
        [`${a} × ${b}`, "="],
        [`units ${x} × ${y}`, `= ${unitsProd} (write ${lastDigit}, carry ${carry})`],
        [`${a} + ${y} + carry ${carry}`, `= ${rest}`],
        ["combine", `${rest}${lastDigit}  →  ${a * b}`],
      ];
    },
    gen: (diff) => {
      const x = diff === "easy" ? ri(1, 4) : ri(1, 9);
      const y = diff === "easy" ? ri(1, 4) : ri(1, 9);
      const a = 10 + x, b = 10 + y;
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
  },
  {
    id: "mult12to19",
    icon: "✕",
    grad: ["#2FA8E0", "#3D6BFF"],
    illus: "ladder",
    title: "Multiplication by 12 to 19",
    titleJa: "12〜19をかける",
    sutraSa: "Ūrdhva-Tiryagbhyām · flag digit",
    sutraEn: "Ultimate & Twice the Penultimate",
    sutraEnJa: "末尾と、その手前の2倍",
    blurb: "The flag digit is the units of 12–19 (the 2…9). Sandwich the number with a 0; from the right, each digit = itself + (flag × the digit to its left), plus any carry. Repeat the same step till the last left digit 0.",
    blurbJa: "旗の数字は12〜19の一の位（2〜9）。数を0ではさみ、右から、各桁＝その桁＋（旗×左どなりの桁）＋繰り上げ。いちばん左の0まで同じ手順をくり返す。",
    steps: [
      "The flag digit is the units digit of the 12–19 multiplier.",
      "Write a 0 before and after the number.",
      "From the right, each digit = itself + (flag × the digit beside it), plus any carry.",
      "Keep the units of each result and carry the rest, until the leading 0 is reached.",
    ],
    stepsJa: [
      "旗の数字は、12〜19の一の位。",
      "数の前と後ろに0を書く。",
      "右から、各桁＝その桁＋（旗×となりの桁）＋繰り上がり。",
      "各結果の一の位を残し、残りを繰り上げ、先頭の0に達するまで続ける。",
    ],
    example: () => ({ n: 243, d: 4 }),
    example2: () => ({ n: 5437, d: 5 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number, d = ex.d as number;
      const s = `0${n}0`.split("").map(Number);
      const rows: ExStep[] = [[`${n} × ${10 + d}`, "="]];
      let carry = 0;
      const out: number[] = [];
      for (let i = s.length - 1; i >= 1; i--) {
        const v = s[i] + d * s[i - 1] + carry;
        out.unshift(v % 10);
        const expr = `${s[i]} + ${d}×${s[i - 1]}${carry ? ` + ${carry}` : ""}`;
        rows.push([expr, `= ${v} → ${lang === "ja" ? "書く" : "write"} ${v % 10}${v >= 10 ? `, ${lang === "ja" ? "繰り上げ" : "carry"} ${Math.floor(v / 10)}` : ""}`]);
        carry = Math.floor(v / 10);
      }
      rows.push([lang === "ja" ? "答え" : "answer", `${out.join("")}`]);
      return rows;
    },
    gen: (diff) => {
      const n = diff === "easy" ? ri(2, 9) : diff === "medium" ? ri(10, 39) : ri(10, 99);
      const d = ri(2, 9);
      return { prompt: `${n} × ${10 + d}`, answer: n * (10 + d) };
    },
  },
  {
    id: "baseBelow10",
    icon: "↘",
    grad: ["#FF5A5F", "#FF947D"],
    illus: "ladder",
    title: "Base Method: Below 10",
    titleJa: "基準数法：10未満",
    sutraSa: "Nikhilam Navatáścaramam Daśataḥ",
    sutraEn: "Nikhilam · base = 10",
    sutraEnJa: "ニキラム・基準は10",
    blurb: "For numbers just under 10, work with how far short of 10 they are.",
    blurbJa: "10に近い数字は、10からどれだけ不足しているかで計算します。",
    steps: [
      "Find each number's deficiency from 10 (10 minus the number).",
      "Cross-subtract: number − other's deficiency, ×10.",
      "Multiply the two deficiencies together.",
      "Add the two parts for the answer.",
    ],
    stepsJa: [
      "それぞれの数の10からの不足数を求める（10−その数）。",
      "交差減算：数 −（相手の不足数）、それを×10する。",
      "2つの不足数をかける。",
      "2つの部分を足して答えにする。",
    ],
    example: () => ({ a: 7, b: 8 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number, x = 10 - a, y = 10 - b;
      if (lang === "ja")
        return [
          [`${a} × ${b}`, "="],
          ["不足数", `10−${a}=${x}、  10−${b}=${y}`],
          ["交差減算 ×10", `(${a}−${y})×10 = ${(a - y) * 10}`],
          ["不足数どうしをかける", `${x}×${y} = ${x * y}`],
          ["足す", `${(a - y) * 10} + ${x * y} = ${a * b}`],
        ];
      return [
        [`${a} × ${b}`, "="],
        ["deficiencies", `10−${a}=${x},  10−${b}=${y}`],
        ["cross-subtract ×10", `(${a}−${y})×10 = ${(a - y) * 10}`],
        ["deficiencies × each other", `${x}×${y} = ${x * y}`],
        ["add", `${(a - y) * 10} + ${x * y} = ${a * b}`],
      ];
    },
    gen: (diff) => {
      const lo = diff === "easy" ? 6 : diff === "medium" ? 3 : 1, hi = 9;
      const a = ri(lo, hi), b = ri(lo, hi);
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
  },
  {
    id: "baseAbove10",
    icon: "↗",
    grad: ["#9B3AE6", "#E33AC0"],
    illus: "ladder",
    title: "Base Method: Above 10",
    titleJa: "基準数法：10より大きい",
    sutraSa: "Nikhilam Navatáścaramam Daśataḥ",
    sutraEn: "surplus over 10",
    sutraEnJa: "10からの余り",
    blurb: "For numbers just over 10, work with how far past 10 they are.",
    blurbJa: "10をわずかに超える数は、10からどれだけ超えているかで計算します。",
    steps: [
      "Find each number's excess over 10 (the number minus 10).",
      "Cross-add: number + other's excess, ×10.",
      "Multiply the two excesses together.",
      "Add the two parts for the answer.",
    ],
    stepsJa: [
      "それぞれの数の10からの超過数を求める（その数−10）。",
      "交差加算：数 ＋（相手の超過数）、それを×10する。",
      "2つの超過数をかける。",
      "2つの部分を足して答えにする。",
    ],
    example: () => ({ a: 14, b: 18 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number, x = a - 10, y = b - 10;
      if (lang === "ja")
        return [
          [`${a} × ${b}`, "="],
          ["超過数", `${a}−10=${x}、  ${b}−10=${y}`],
          ["交差加算 ×10", `(${a}+${y})×10 = ${(a + y) * 10}`],
          ["超過数どうしをかける", `${x}×${y} = ${x * y}`],
          ["足す", `${(a + y) * 10} + ${x * y} = ${a * b}`],
        ];
      return [
        [`${a} × ${b}`, "="],
        ["excesses", `${a}−10=${x},  ${b}−10=${y}`],
        ["cross-add ×10", `(${a}+${y})×10 = ${(a + y) * 10}`],
        ["excesses × each other", `${x}×${y} = ${x * y}`],
        ["add", `${(a + y) * 10} + ${x * y} = ${a * b}`],
      ];
    },
    gen: (diff) => {
      const hi = diff === "easy" ? 14 : diff === "medium" ? 17 : 19;
      const a = ri(11, hi), b = ri(11, hi);
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
  },
  {
    id: "square5",
    icon: "²",
    grad: ["#FFC93C", "#FF9F1C"],
    illus: "squaregrid",
    title: "Square of a Number Ending with 5",
    titleJa: "5で終わる数の2乗",
    sutraSa: "Ekadhikena Pūrvena",
    sutraEn: "10's part × its next number, then 25",
    sutraEnJa: "十の位×次の数、そして25",
    blurb: "Step 1: 10's part × its next number → first part. Step 2: 5 × 5 = 25 → second part (always).",
    blurbJa: "手順1：十の位の部分 ×（その次の数）→ 最初の部分。手順2：5 × 5 = 25 → 2番目の部分（いつも）。",
    steps: [
      "Drop the 5 and call the front part n.",
      "Multiply n by (n + 1).",
      "Write 25 right after that result.",
      "That's the whole square.",
    ],
    stepsJa: [
      "5を外し、残りの数をnとする。",
      "n×(n+1)を計算する。",
      "その結果の後ろに25を書く。",
      "それで2乗の答え全体になる。",
    ],
    example: () => ({ n: 3 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number;
      if (lang === "ja")
        return [
          [`${n * 10 + 5}²`, "="],
          ["前の部分", `${n}`],
          [`${n} × ${n + 1}`, `= ${n * (n + 1)}`],
          ["25を付ける", `${n * (n + 1)}25  →  ${n * (n + 1) * 100 + 25}`],
        ];
      return [
        [`${n * 10 + 5}²`, "="],
        ["front part", `${n}`],
        [`${n} × ${n + 1}`, `= ${n * (n + 1)}`],
        ["append 25", `${n * (n + 1)}25  →  ${n * (n + 1) * 100 + 25}`],
      ];
    },
    example2: () => ({ n: 11 }),
    tip: "Always ends in 25!",
    tipJa: "おわりは いつも 25！",
    gen: (diff) => {
      const n = diff === "easy" ? ri(1, 9) : diff === "medium" ? ri(1, 12) : ri(1, 19);
      const num = n * 10 + 5;
      return { prompt: `${num}²`, answer: num * num };
    },
  },
  {
    id: "squareStart5",
    icon: "²",
    grad: ["#D81B60", "#F48FB1"],
    illus: "squaregrid",
    title: "Square of a Number Starting with 5",
    titleJa: "5から始まる数の2乗",
    sutraSa: "Corollary · (a+b)² identity",
    sutraEn: "25 + units, then units squared",
    sutraEnJa: "25＋単位、そして単位の2乗",
    blurb: "Step 1: 5 × 5 = 25, then add the units digit once → first part. Step 2: units × units → second part (always 2 digits).",
    blurbJa: "手順1：5 × 5 = 25 に、一の位を1回たす → 最初の部分。手順2：一の位 × 一の位 → 2番目の部分（いつも2桁）。",
    steps: [
      "Split the number into the leading 5 and the rest, X.",
      "5 × 5 = 25, then add X once. That's the first part.",
      "X × X is the second part. It fills the last two digits.",
      "If X² spills past two digits, carry the extra into the first part.",
    ],
    stepsJa: [
      "数を、先頭の5と残りのXに分ける。",
      "5×5=25に、Xを1回足す――それが最初の部分。",
      "X×Xが2番目の部分――最後の2桁を埋める。",
      "X²が2桁を超えたら、あふれた分を最初の部分に繰り上げる。",
    ],
    example: () => ({ k: 1, x: 4 }),
    exSteps: (ex, lang) => {
      const k = ex.k as number, x = ex.x as number;
      const num = 5 * Math.pow(10, k) + x;
      const firstPart = 25 * Math.pow(10, k - 1) + x;
      const secondPart = String(x * x).padStart(2, "0");
      if (lang === "ja")
        return [
          [`${num}²`, "="],
          [`十: (5×5) + ${x}`, `= ${firstPart}`],
          [`一: ${x} × ${x}`, `= ${secondPart}  →  ${num * num}`],
        ];
      return [
        [`${num}²`, "="],
        [`tens: (5×5) + ${x}`, `= ${firstPart}`],
        [`units: ${x} × ${x}`, `= ${secondPart}  →  ${num * num}`],
      ];
    },
    example2: () => ({ k: 2, x: 12 }),
    tip: "It's the square of a number starting with 5!",
    tipJa: "5ではじまる数の 2乗だよ！",
    gen: (diff) => {
      /* 5xyz² runs to seven digits; 5xy² stays mental while x² has three digits */
      const k = diff === "easy" ? 1 : 2;
      const x = diff === "easy" ? ri(0, 9) : ri(1, diff === "medium" ? 15 : 31);
      const num = 5 * Math.pow(10, k) + x;
      return { prompt: `${num}²`, answer: num * num };
    },
  },
  {
    id: "subFromPower10",
    icon: "−",
    grad: ["#5865F2", "#8E7BFF"],
    illus: "ladder",
    title: "Subtraction (from 10's Multiples)",
    titleJa: "10・100・1000…からのひき算",
    sutraSa: "Nikhilam Navatáścaramam Daśataḥ",
    sutraEn: "All from 9 and the Last from 10 (Nikhilam)",
    sutraEnJa: "すべて9から、最後は10から（ニキラム）",
    blurb: "Best when the minuend ends in zeros (a power of 10). Subtract each digit from 9, and the last digit from 10. Solve left to right.",
    blurbJa: "引かれる数が0で終わる（10のべき乗の）ときに使う。各桁を9から、最後の桁だけ10から引く。左から右へ解く。",
    methodTitle: "When to use",
    methodTitleJa: "使うとき",
    steps: [
      "Line the number up against all-9s (one less than the power of 10).",
      "Subtract every digit from 9, except the last.",
      "Subtract the last digit from 10 instead.",
      "Read the digits together. Done, no borrowing.",
    ],
    stepsJa: [
      "すべて9の数（べき乗より1小さい数）と桁をそろえる。",
      "最後の桁以外は、それぞれ9から引く。",
      "最後の桁だけは10から引く。",
      "桁を並べて読む――繰り下がりなしで完成。",
    ],
    example: () => ({ base: 100000, x: 35875 }),
    example2: () => ({ base: 10000, x: 78 }),
    exSteps: (ex, lang) => {
      const base = ex.base as number, x = ex.x as number;
      const s = String(x).padStart(String(base - 1).length, "0");
      const out = s.split("").map((c, i) => (i === s.length - 1 ? 10 - +c : 9 - +c));
      if (lang === "ja")
        return [
          [`${fmt(base)} − ${fmt(x)}`, "="],
          [`${x} の各桁`, s.split("").join(" ")],
          ["9,9,…,10 から各桁を引く", out.join(" ")],
          ["並べて読む", `${out.join("")}  →  ${base - x}`],
        ];
      return [
        [`${fmt(base)} − ${fmt(x)}`, "="],
        [`digits of ${x}`, s.split("").join(" ")],
        ["9,9,…,10 minus each digit", out.join(" ")],
        ["read together", `${out.join("")}  →  ${base - x}`],
      ];
    },
    gen: (diff) => {
      const base = diff === "easy" ? 1000 : diff === "medium" ? 10000 : 100000;
      const x = ri(Math.floor(base / 10) + 1, base - 1);
      return { prompt: `${fmt(base)} − ${fmt(x)}`, answer: base - x };
    },
  },
  {
    id: "digitsum",
    icon: "Σ",
    grad: ["#FF4E9E", "#B14EFF"],
    illus: "loop",
    title: "Digit Sum (DS)",
    titleJa: "数字和（DS）",
    sutraSa: "Chapter · Digit Sum (DS)",
    sutraEn: "Casting out 9",
    sutraEnJa: "9を取りのぞく",
    blurb: "Add the digits to reach one digit. Cast out 9s i.e. treat it as 0. If a sum is two digits, add again till it turns out single digit.",
    blurbJa: "各桁の数字をたして1桁にする。9は消す（0とみなす）。合計が2桁になったら、1桁になるまでもう一度たす。",
    methodTitle: "Procedure",
    methodTitleJa: "手順",
    steps: [
      "Add up all the digits of the number.",
      "If the total is more than one digit, add its digits again.",
      "Keep going until one digit remains. That's the digit sum.",
    ],
    stepsJa: [
      "数のすべての桁を足す。",
      "合計が2桁以上なら、その桁をもう一度足す。",
      "1桁になるまで続ける――それが各桁の合計。",
    ],
    example: () => ({ n: 512 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number;
      const s = String(n)
        .split("")
        .reduce((a, c) => a + +c, 0);
      if (lang === "ja")
        return [
          [`${n} の各桁の合計`, "="],
          [`${n} の各桁`, `${String(n).split("").join(" + ")} = ${s}`],
          [
            "1桁？",
            s > 9 ? `${String(s).split("").join("+")} = ${1 + ((s - 1) % 9)}` : `はい → ${s}`,
          ],
        ];
      return [
        [`digit sum of ${n}`, "="],
        [`digits of ${n}`, `${String(n).split("").join(" + ")} = ${s}`],
        [
          "single digit?",
          s > 9 ? `${String(s).split("").join("+")} = ${1 + ((s - 1) % 9)}` : `yes → ${s}`,
        ],
      ];
    },
    tip: "Work out every Digit Sum in your head!",
    tipJa: "桁の和は 頭の中で！",
    gen: (diff) => {
      const n = diff === "easy" ? ri(10, 99) : diff === "medium" ? ri(100, 9999) : ri(1000, 999999);
      const ds = n % 9;   /* 9 is cast out: the lesson writes it as 0 */
      return { prompt: `Digit sum of ${fmt(n)}`, answer: ds };
    },
  },
  /* ---------- after Digit Sum · checking answers with it (p126, p127) ---------- */
  {
    id: "verifyDS",
    icon: "◯",
    grad: ["#3A1F78", "#2B1A63"],
    illus: "loop",
    title: "Verify with Digit Sum",
    titleJa: "数字和でたしかめ算",
    sutraSa: "Verify · Digit Sum check",
    sutraEn: "Do the sum on the digit sums",
    sutraEnJa: "数字和どうしで計算する",
    blurb: "Addition: DS(A) + DS(B) = DS(Answer).\nSubtraction: DS(A) − DS(B) = DS(Answer). If negative, add 9.\nMultiplication: DS(A) × DS(B) = DS(Answer).\nDivision: Dividend = Divisor × Quotient + Remainder (check via DS).",
    blurbJa: "たし算：DS(A) + DS(B) = DS(答え)。\nひき算：DS(A) − DS(B) = DS(答え)。マイナスになったら9をたす。\nかけ算：DS(A) × DS(B) = DS(答え)。\nわり算：わられる数 = わる数 × 商 + あまり（DSでたしかめる）。",
    methodTitle: "Rules",
    methodTitleJa: "ルール",
    steps: [
      "Find the Digit Sum of each number in the question.",
      "Do the same operation on those Digit Sums, and reduce to one digit.",
      "Find the Digit Sum of the answer.",
      "If they match, the answer checks out ◯. If not, it is wrong.",
    ],
    stepsJa: [
      "問題のそれぞれの数の数字和を求める。",
      "その数字和どうしで同じ計算をし、1桁にする。",
      "答えの数字和を求める。",
      "一致すれば答えは正しい ◯。ちがえばまちがい ✕。",
    ],
    example: () => ({ q: "5963 + 3278 + 5649", ans: 14890 }),
    example2: () => ({ q: "7342 − 4796", ans: 2546 }),
    exSteps: (ex, lang) => {
      const ans = ex.ans as number;
      const ds = 1 + ((ans - 1) % 9);
      return [
        [`${ex.q} = ${ans}`, ""],
        [lang === "ja" ? "答えの数字和" : "DS of the answer", `${ds}`],
      ];
    },
    gen: (diff, stage) => {
      /* The stage shows a worked sum, right or wrong, and the player verifies it
         with digit sums: 1 +, 2 −, 3 ×, 4 ÷, 5 mixed. Without a stage (Blitz,
         daily) it is a plain +, − or × to work out. */
      const op = stage ? (stage <= 4 ? stage : ri(1, 4)) : ri(1, 3);
      const ds = (n: number) => 1 + ((n - 1) % 9);
      /* Big numbers, as in the book: additions of two or three 3–5 digit
         numbers (#### + ### + ####), subtractions of 4–5 digit numbers,
         4-digit × 2-digit products. Blitz keeps one size per difficulty. */
      const num = (dg: number) => ri(10 ** (dg - 1) + 1, 10 ** dg - 1);
      const sizes = diff === "easy" ? [3, 4, 4] : diff === "medium" ? [3, 4, 5] : [4, 5, 5];
      const big = () => (stage ? num(sizes[ri(0, 2)]) : num(diff === "easy" ? 2 : diff === "medium" ? 3 : 4));
      const mate = (a: number) => (stage ? num(ri(3, String(a).length)) : num(String(a).length));
      const lo = diff === "easy" ? 11 : diff === "medium" ? 101 : 1001;
      const hi = diff === "easy" ? 99 : diff === "medium" ? 999 : 9999;
      /* A wrong answer that is 99% right: the unit digit is kept (so checking
         the last digit cannot tell), and exactly one other digit is changed —
         by 1 to 8, never 9, so the digit-sum check always catches it. */
      const nearWrong = (x: number) => {
        const d = String(x).split("").map(Number);
        if (d.length < 2) return x + 1;
        for (;;) {
          const i = d.length >= 3 ? ri(1, d.length - 2) : 0;   /* a middle digit when there is one: never the last, rarely the first */
          const delta = ri(1, 8) * (Math.random() < 0.5 ? -1 : 1);
          const v = d[i] + delta;
          if (v < 0 || v > 9 || (i === 0 && v === 0)) continue;
          const out = [...d]; out[i] = v;
          return Number(out.join(""));
        }
      };
      const sym = ["", "+", "−", "×"][op] ?? "";
      const verb = (["", "Add", "Subtract", "Multiply"][op] ?? "") as string;
      const verbJa = (["", "たす", "ひく", "かける"][op] ?? "") as string;
      const build = (terms: number[], ans: number) => {
        const wrong = nearWrong(ans);
        const dsT = terms.map(ds);
        const raw = op === 1 ? dsT.reduce((x, y) => x + y, 0) : op === 2 ? dsT[0] - dsT[1] : dsT[0] * dsT[1];
        const chk = raw <= 0 ? raw + 9 : ds(raw);
        const neg = (x: number) => (x < 0 ? `−${-x}` : String(x));
        const expr = dsT.join(` ${sym} `);
        /* a Digit Sum of 9 is the same as 0 (the book writes "9 or 0"), so it
           is never shown as a bare 0 or a bare 9 */
        const nine = (v: number, en: boolean) => (v === 9 || v === 0 ? (en ? "9 or 0" : "9 または 0") : String(v));
        const step = (en: boolean) => raw === 0
          ? `${expr} = ${nine(0, en)}`
          : raw < 0
          ? `${expr} = ${neg(raw)} → ${neg(raw)} + 9 → ${nine(chk, en)}`
          : `${expr} = ${raw}${raw !== chk ? ` → ${nine(chk, en)}` : raw === 9 ? (en ? " (9 or 0)" : "（9 または 0）") : ""}`;
        const dsList = (en: boolean) => terms.map((t, i) => (en ? `DS of ${t} → ${nine(dsT[i], true)}` : `${t} の数字和 → ${nine(dsT[i], false)}`)).join(en ? ", " : "、");
        const why = (shown: number): [string, string] => {
          const ok = ds(shown) === chk;
          return [
            `${dsList(true)}. ${verb}: ${step(true)}. DS of ${shown} → ${nine(ds(shown), true)}, so the answer is ${ok ? "correct ◯" : "not correct ✕"}`,
            `${dsList(false)}。${verbJa}：${step(false)}。${shown} の数字和 → ${nine(ds(shown), false)}。だから答えは${ok ? "正しい ◯" : "まちがい ✕"}`,
          ];
        };
        return {
          prompt: terms.join(` ${sym} `), answer: ans,
          verify: { right: String(ans), wrong: String(wrong), whyRight: why(ans), whyWrong: why(wrong) },
        };
      };
      if (op === 1) {
        /* two or three numbers, three more often in a stage */
        const terms = [big(), big()];
        if (stage && Math.random() < 0.6) terms.push(big());
        return build(terms, terms.reduce((x, y) => x + y, 0));
      }
      if (op === 2) {
        let a = big(), b = mate(a);
        if (a < b) [a, b] = [b, a];
        if (a === b) a += ri(1, 9);
        return build([a, b], a - b);
      }
      if (op === 3) {
        const a = stage ? num(Math.min(4, sizes[ri(0, 2)])) : ri(lo, hi), b = diff === "easy" ? ri(2, 9) : ri(11, 99);
        return build([a, b], a * b);
      }
      /* Division: Dividend = Divisor × Quotient + Remainder, checked by digit sums. */
      const d = diff === "hard" ? ri(11, 99) : ri(3, 9);
      const q = ri(diff === "easy" ? 11 : 101, diff === "easy" ? 99 : 999), r = ri(1, d - 1);
      const n = d * q + r;
      /* the wrong quotient keeps its unit digit too */
      let wq = q, wr = r;
      do { if (Math.random() < 0.6) wq = nearWrong(q); else wr = Math.max(0, Math.min(d - 1, r + (Math.random() < 0.5 ? -1 : 1) * ri(1, 3))); }
      while (ds(d * wq + wr) === ds(n));
      const why = (qq: number, rr: number): [string, string] => {
        const raw = ds(d) * ds(qq) + ds(rr);
        const ok = ds(raw) === ds(n);
        return [
          `DS: Divisor ${ds(d)} × Quotient ${ds(qq)} + Remainder ${ds(rr)} = ${raw} → ${ds(raw)}. DS of Dividend ${n} → ${ds(n)}, so the answer is ${ok ? "correct ◯" : "not correct ✕"}`,
          `数字和：わる数 ${ds(d)} × 商 ${ds(qq)} + あまり ${ds(rr)} = ${raw} → ${ds(raw)}。わられる数 ${n} の数字和 → ${ds(n)}。だから答えは${ok ? "正しい ◯" : "まちがい ✕"}`,
        ];
      };
      return {
        prompt: `${n} ÷ ${d}`, answer: q,
        verify: { right: `${q} R ${r}`, wrong: `${wq} R ${wr}`, whyRight: why(q, r), whyWrong: why(wq, wr) },
      };
    },
  },
  {
    id: "mult9",
    icon: "✕",
    grad: ["#F4511E", "#FFB74D"],
    illus: "loop",
    title: "Multiplication by 9",
    titleJa: "9をかける",
    sutraSa: "Corollary · Ekanyūnena Pūrvena",
    sutraEn: "add & subtract method",
    sutraEnJa: "たして引く方法",
    blurb: "Answer in two parts, with no multiplication! Left: the number − 1, then minus the rest digits (all except the units). Right: 10 − the units digit.",
    blurbJa: "かけ算なしで答えを2つの部分に分けます。左：数 − 1 から、残りの数字（一の位以外）を引く。右：10 − 一の位。",
    steps: [
      "Take the number and subtract 1.",
      "From that, subtract all the digits except the units. This is the left part.",
      "Take the 10's complement of the units digit. This is the right part.",
      "Write the two parts side by side.",
    ],
    stepsJa: [
      "数から1を引く。",
      "そこから一の位を除いた部分を引く――これが左の部分。",
      "一の位の10の補数を求める――これが右の部分。",
      "2つの部分を並べて書く。",
    ],
    example: () => ({ n: 32 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number;
      const rest = Math.floor(n / 10), u = n % 10;
      const left = n - 1 - rest, right = 10 - u;
      if (lang === "ja")
        return [
          [`${n} × 9`, "="],
          ["左の部分", `(${n} − 1) − ${rest} = ${left}`],
          ["右の部分", `${u} の補数 = ${right}`],
          ["並べる", `${left} | ${right}  →  ${n * 9}`],
        ];
      return [
        [`${n} × 9`, "="],
        ["left part", `(${n} − 1) − ${rest} = ${left}`],
        ["right part", `complement of ${u} = ${right}`],
        ["put together", `${left} | ${right}  →  ${n * 9}`],
      ];
    },
    example2: () => ({ n: 423 }),
    tip: "Multiplication by 9, but no multiplication!",
    tipJa: "9のかけ算、なのにかけ算なし！",
    gen: (diff) => {
      // a units digit of 0 has no single-digit 10's complement, so the book's rule needs one
      let n: number;
      do {
        n = diff === "easy" ? ri(2, 9) : diff === "medium" ? ri(10, 99) : ri(100, 999);
      } while (n % 10 === 0);
      return { prompt: `${n} × 9`, answer: n * 9 };
    },
  },
  {
    id: "mult111",
    icon: "✕",
    grad: ["#00897B", "#4DD0C4"],
    illus: "grid",
    title: "Multiplying by 111",
    titleJa: "111をかける",
    sutraSa: "Corollary · Ekadhikena",
    sutraEn: "Double-Naught Sandwich",
    sutraEnJa: "ゼロ2つのサンドイッチ",
    blurb: "Write two zeros before and after the number.\nSlide a 3-digit window from right to left and add each group of three digits.",
    blurbJa: "数の前と後ろに0を2つずつ書く。\n3けたの窓を右から左へずらし、3つの数字をたしていく。",
    steps: ["Write two zeros before and after the number.", "Start at the right: add the three digits in the window.", "Write the units digit; carry the tens to the left.", "Slide the window one place left and repeat."],
    stepsJa: ["数の前と後ろに0を2つずつ書く。", "右はしから、窓の中の3つの数字をたす。", "一の位を書き、十の位は左へくり上げる。", "窓を1つ左へずらして、くり返す。"],
    example: () => ({ n: 4213 }),
    example2: () => ({ n: 8756 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number, a = Math.floor(n / 10), b = n % 10, s = a + b;
      if (lang === "ja")
        return [[`${n} × 111`, "="], [`${n} の各桁`, `${a} と ${b}`], [`合計 ${a}+${b}`, `= ${s}`], ["2回入れる", `${a} ${s} ${s} ${b}  →  ${n * 111}`]];
      return [[`${n} × 111`, "="], [`digits of ${n}`, `${a} and ${b}`], [`sum ${a}+${b}`, `= ${s}`], ["slot it twice", `${a} ${s} ${s} ${b}  →  ${n * 111}`]];
    },
    gen: (diff) => {
      let n: number;
      if (diff === "easy") { do { n = ri(10, 89); } while (Math.floor(n / 10) + (n % 10) >= 10); }
      else { n = ri(10, 99); }
      return { prompt: `${n} × 111`, answer: n * 111 };
    },
  },
  {
    id: "balancing",
    icon: "⚖",
    grad: ["#6D4C41", "#BCAAA4"],
    illus: "ladder",
    title: "Balancing Method – Thumb Rule",
    titleJa: "バランス法（親指のルール）",
    sutraSa: "Corollary · balancing",
    sutraEn: "Balancing Method – Thumb Rule",
    sutraEnJa: "バランス法",
    blurb:
      "Start from the right. Keep only the units digit in each segment, and carry the remaining digit(s) to the segment on the left. Continue until every segment, except the leftmost one, contains only one digit. Balancing is the final step in obtaining the answer.",
    blurbJa:
      "右から始めます。各区切りは一の位だけを残し、残りの数字を左の区切りへ送ります。いちばん左以外のすべての区切りが1桁になるまで続けます。バランスは答えを出す最後の手順です。",
    methodTitle: "How it works",
    methodTitleJa: "しくみ",
    steps: [
      "Write the answer in its segments, right to left.",
      "Keep the units digit of the rightmost segment.",
      "Carry everything above it into the segment on its left.",
      "Repeat until only the leftmost segment may hold more than one digit.",
    ],
    stepsJa: [
      "答えを区切りのまま、右から左に並べる。",
      "いちばん右の区切りは一の位だけ残す。",
      "それより上の位を左の区切りへ繰り上げる。",
      "いちばん左以外がすべて1桁になるまでくり返す。",
    ],
    example: () => ({ segs: "24|51|39" }),
    example2: () => ({ segs: "20|76|8|35|143|46" }),
    exSteps: (ex, lang) => {
      const segs = String(ex.segs).split("|").map(Number);
      const val = segs.reduce((acc, v, i) => acc + v * Math.pow(10, segs.length - 1 - i), 0);
      /* Walk right to left exactly as the page does, showing what each segment
         keeps and what it hands on. */
      const kept: number[] = [];
      let carry = 0;
      for (let i = segs.length - 1; i >= 0; i--) {
        const v = segs[i] + carry;
        kept.unshift(i === 0 ? v : v % 10);
        carry = i === 0 ? 0 : Math.floor(v / 10);
      }
      const label = segs.join(" | ");
      if (lang === "ja")
        return [
          [label, ""],
          ["右から繰り上げる", kept.join(" | ")],
          ["読むと", `${val}`],
        ];
      return [
        [label, ""],
        ["carry from the right", kept.join(" | ")],
        ["read it off", `${val}`],
      ];
    },
    gen: (diff) => {
      const n = diff === "easy" ? 3 : 4;
      const segs: number[] = [ri(1, 9)];
      for (let i = 1; i < n; i++) segs.push(ri(10, 99));
      const val = segs.reduce((acc, v, k) => acc + v * Math.pow(10, segs.length - 1 - k), 0);
      return { prompt: segs.join(" | "), answer: val };
    },
  },
  {
    id: "baseBelow100",
    icon: "↘",
    grad: ["#C2185B", "#F06292"],
    illus: "ladder",
    title: "Multiplication – Below Base 100",
    titleJa: "基準数法：100未満",
    sutraSa: "Nikhilam Navatáścaramam Daśataḥ",
    sutraEn: "deficiency from base 100",
    sutraEnJa: "基準100からの不足",
    blurb: "Find each number's deficiency from the base (100). Cross-subtract → left part. Multiply the deficiencies → right part (2 digits).",
    blurbJa: "それぞれの数の、基準（100）からの不足分を求める。たすきに引く → 左の部分。不足分どうしをかける → 右の部分（2桁）。",
    methodTitle: "Steps",
    methodTitleJa: "手順",
    steps: ["Find each number's deficiency from 100.", "Cross-subtract: number − other's deficiency, ×100.", "Multiply the two deficiencies together.", "Add the two parts for the answer."],
    stepsJa: ["それぞれの数の100からの不足数を求める。", "交差減算：数 −（相手の不足数）、それを×100する。", "2つの不足数をかける。", "2つの部分を足して答えにする。"],
    example: () => ({ a: 96, b: 98 }),
    example2: () => ({ a: 83, b: 97 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number, x = 100 - a, y = 100 - b;
      if (lang === "ja")
        return [
          [`${a} × ${b}`, "="],
          ["不足数", `100−${a}=${x}、  100−${b}=${y}`],
          ["交差減算 ×100", `(${a}−${y})×100 = ${(a - y) * 100}`],
          ["不足数どうしをかける", `${x}×${y} = ${x * y}`],
          ["足す", `${(a - y) * 100} + ${x * y} = ${a * b}`],
        ];
      return [
        [`${a} × ${b}`, "="],
        ["deficiencies", `100−${a}=${x},  100−${b}=${y}`],
        ["cross-subtract ×100", `(${a}−${y})×100 = ${(a - y) * 100}`],
        ["deficiencies × each other", `${x}×${y} = ${x * y}`],
        ["add", `${(a - y) * 100} + ${x * y} = ${a * b}`],
      ];
    },
    gen: (diff) => {
      const lo = diff === "easy" ? 96 : diff === "medium" ? 91 : 88;
      const a = ri(lo, 99), b = ri(lo, 99);
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
  },
  {
    id: "baseAbove100",
    icon: "↗",
    grad: ["#5E35B1", "#9575CD"],
    illus: "ladder",
    title: "Multiplication – Above Base 100",
    titleJa: "基準数法：100より大きい",
    sutraSa: "Nikhilam Navatáścaramam Daśataḥ",
    sutraEn: "surplus over base 100",
    sutraEnJa: "基準100からの余り",
    blurb: "Find each number's surplus over the base (100). Cross-add → left part. Multiply the surpluses → right part (2 digits).",
    blurbJa: "それぞれの数の、基準（100）をこえた分を求める。たすきにたす → 左の部分。こえた分どうしをかける → 右の部分（2桁）。",
    methodTitle: "Steps",
    methodTitleJa: "手順",
    steps: ["Find each number's excess over 100.", "Cross-add: number + other's excess, ×100.", "Multiply the two excesses together.", "Add the two parts for the answer."],
    stepsJa: ["それぞれの数の100からの超過数を求める。", "交差加算：数 ＋（相手の超過数）、それを×100する。", "2つの超過数をかける。", "2つの部分を足して答えにする。"],
    example: () => ({ a: 104, b: 107 }),
    example2: () => ({ a: 112, b: 115 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number, x = a - 100, y = b - 100;
      if (lang === "ja")
        return [
          [`${a} × ${b}`, "="],
          ["超過数", `${a}−100=${x}、  ${b}−100=${y}`],
          ["交差加算 ×100", `(${a}+${y})×100 = ${(a + y) * 100}`],
          ["超過数どうしをかける", `${x}×${y} = ${x * y}`],
          ["足す", `${(a + y) * 100} + ${x * y} = ${a * b}`],
        ];
      return [
        [`${a} × ${b}`, "="],
        ["excesses", `${a}−100=${x},  ${b}−100=${y}`],
        ["cross-add ×100", `(${a}+${y})×100 = ${(a + y) * 100}`],
        ["excesses × each other", `${x}×${y} = ${x * y}`],
        ["add", `${(a + y) * 100} + ${x * y} = ${a * b}`],
      ];
    },
    gen: (diff) => {
      const hi = diff === "easy" ? 104 : diff === "medium" ? 109 : 115;
      const a = ri(101, hi), b = ri(101, hi);
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
  },
  {
    id: "additionGeneral",
    icon: "➕",
    grad: ["#43A047", "#A5D6A7"],
    illus: "numberline",
    title: "Mental Addition – Complete the Ten First",
    titleJa: "暗算の足し算 ― まず10をつくる",
    sutraSa: "Sankalana-Vyavakalanabhyām",
    sutraEn: "The Bar Method",
    sutraEnJa: "バー（棒）法",
    blurb: "Make friendly tens: pair digits that add to 10. Group tens with tens, units with units, left to right.",
    blurbJa: "10になる友だちの数どうしを組にして、きりのいい10をつくる。十の位は十の位、一の位は一の位でまとめ、左から右へ。",
    methodTitle: "The Idea",
    methodTitleJa: "考え方",
    steps: ["Start with the leftmost place values.", "Add them and fold the result into a running total.", "Bring in the next place value and add again.", "Keep going until every digit has been added in."],
    stepsJa: ["一番左の桁の値から始める。", "それらを足して、途中の合計に組み込む。", "次の桁の値を取り入れて、また足す。", "すべての桁を足し終えるまで続ける。"],
    example: () => ({ a: 342, b: 256 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number;
      const sa = String(a), sb = String(b), len = Math.max(sa.length, sb.length);
      const pa = sa.padStart(len, "0"), pb = sb.padStart(len, "0");
      let running = 0;
      const rows: ExStep[] = [[`${a} + ${b}`, "="]];
      for (let i = 0; i < len; i++) {
        const place = Math.pow(10, len - 1 - i);
        const da = +pa[i], db = +pb[i];
        running += (da + db) * place;
        const left =
          lang === "ja"
            ? `+${da * place || da} と +${db * place || db}`
            : `+${da * place || da} and +${db * place || db}`;
        const right = lang === "ja" ? `途中の合計 = ${running}` : `running total = ${running}`;
        rows.push([left, right]);
      }
      return rows;
    },
    gen: (diff) => {
      const digits = diff === "easy" ? 2 : diff === "medium" ? 3 : 4;
      const lo = Math.pow(10, digits - 1), hi = Math.pow(10, digits) - 1;
      const a = ri(lo, hi), b = ri(lo, hi);
      return { prompt: `${a} + ${b}`, answer: a + b };
    },
  },
  {
    id: "subtractionGeneral",
    icon: "−",
    grad: ["#C4001F", "#FF6B6B"],
    illus: "numberline",
    title: "Subtraction – General Method",
    titleJa: "引き算：一般の方法",
    sutraSa: "Nikhilam Navatáścaramam Daśataḥ",
    sutraEn: "All from 9, Last from 10",
    sutraEnJa: "すべて9から、最後は10から",
    blurb: "If an upper digit is smaller, take the complement of the difference. Last digit → from 10; other digits → from 9. Reduce the left digit by 1 when needed.",
    blurbJa: "上の数字が小さいときは、差の補数をとる。最後の桁は10から、ほかの桁は9から。必要なときは左の桁を1減らす。",
    methodTitle: "Steps",
    methodTitleJa: "手順",
    steps: [
      "Go column by column, left to right.",
      "Upper digit larger? Subtract it straight.",
      "Upper digit smaller? Subtract the other way, then take the complement: 10 for the last column, 9 for the rest.",
      "Each time you do that, reduce the digit on its left by one.",
    ],
    stepsJa: [
      "左から右へ、けたごとに進む。",
      "上の数字が大きければ、そのまま引く。",
      "小さければ逆に引き、補数をとる。最後のけたは10から、ほかは9から。",
      "そのたびに、左どなりのけたを1減らす。",
    ],
    example: () => ({ a: 624, b: 347 }),
    example2: () => ({ a: 62535, b: 26756 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number;
      const A = String(a).split("").map(Number);
      const B = String(b).padStart(A.length, "0").split("").map(Number);

      /* Decide the columns right to left, carrying the reduction leftwards, then
         read them back in page order. Each column's shown digit is the answer's
         digit — an earlier version displayed the complement of the raw upper
         digit, which contradicted the total it printed underneath. */
      const cols: { up: number; comp: boolean; digit: number }[] = new Array(A.length);
      let take = 0;
      for (let i = A.length - 1; i >= 0; i--) {
        const up = A[i] - take;
        if (up < B[i]) {
          cols[i] = { up, comp: true, digit: 10 - (B[i] - up) };
          take = 1;
        } else {
          cols[i] = { up, comp: false, digit: up - B[i] };
          take = 0;
        }
      }
      const rows: [string, string][] = [[`${fmt(a)} − ${fmt(b)}`, ""]];
      for (let i = 0; i < A.length; i++) {
        const { up, comp, digit } = cols[i];
        const last = i === A.length - 1;
        const place = lang === "ja"
          ? (i === 0 ? "左" : last ? "最後" : "中")
          : (i === 0 ? "left" : last ? "last" : "middle");
        rows.push(
          comp
            ? [`${place}: ${B[i]} − ${up} = ${B[i] - up}`, `(10−${B[i] - up}) = ${digit}`]
            : [`${place}: ${up} − ${B[i]}`, `= ${digit}`]
        );
      }
      rows.push([lang === "ja" ? "答え" : "answer", `${fmt(a - b)}`]);
      return rows;
    },
    gen: (diff) => {
      const digits = diff === "easy" ? 2 : diff === "medium" ? 3 : 4;
      const hi = Math.pow(10, digits) - 1, lo = Math.pow(10, digits - 1);
      const a = ri(Math.floor(hi / 2), hi);
      const b = ri(lo, a - 1);
      return { prompt: `${fmt(a)} − ${fmt(b)}`, answer: a - b };
    },
  },

  {
    id: "subOtherThan10s",
    icon: "−",
    grad: ["#455A64", "#90A4AE"],
    illus: "ladder",
    title: "Subtraction (other than 10's Multiples)",
    titleJa: "4000・7000…からのひき算",
    sutraSa: "Corollary · Nikhilam",
    sutraEn: "reduce the leading digit by 1",
    sutraEnJa: "先頭の桁を1減らす",
    blurb: "For minuends like 4000/7000, drop the leading digit by 1. Apply All from 9 & Last from 10 (Nikhilam) to the remaining zeros.",
    blurbJa: "4000や7000のような数から引くときは、先頭の数字を1つ小さくする。残りの0の部分は「すべて9から、最後は10から」（ニキラム）で引く。",
    methodTitle: "The Trick",
    methodTitleJa: "コツ",
    steps: ["Find the complement of the number being subtracted: what completes it to the next power of ten.", "Add that complement to the first number.", "Subtract that same power of ten from the result.", "That's the answer, with no borrowing needed."],
    stepsJa: ["引く数の補数を求める――次のべき乗数を完成させる数。", "その補数を最初の数に足す。", "結果からそのべき乗数を引く。", "それが答え――繰り下がり不要。"],
    example: () => ({ a: 4000, b: 628 }),
    example2: () => ({ a: 8000, b: 5732 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number;
      const k = String(b).length, base = Math.pow(10, k), comp = base - b;
      if (lang === "ja")
        return [
          [`${a} − ${b}`, "="],
          [`${b} の補数`, `${base} − ${b} = ${comp}`],
          [`${a} に足す`, `${a} + ${comp} = ${a + comp}`],
          [`${base} を引く`, `${a + comp} − ${base} = ${a + comp - base}`],
        ];
      return [
        [`${a} − ${b}`, "="],
        [`complement of ${b}`, `${base} − ${b} = ${comp}`],
        [`add to ${a}`, `${a} + ${comp} = ${a + comp}`],
        [`subtract ${base}`, `${a + comp} − ${base} = ${a + comp - base}`],
      ];
    },
    gen: (diff) => {
      const k = diff === "easy" ? 2 : diff === "medium" ? 3 : 4;
      const base = Math.pow(10, k);
      const b = ri(Math.floor(base / 10) + 1, base - 1);
      const a = ri(b + 1, b + base * 2);
      return { prompt: `${a} − ${b}`, answer: a - b };
    },
  },
  /* ---------- World 4 · sub-base multiples of 10 (p79, p89) ---------- */
  /* p.131 — Addition, General Method: the Bar Method */
  {
    id: "baseBelow20to90",
    icon: "✕",
    grad: ["#1FA8C9", "#2F6BE0"],
    illus: "grid",
    title: "Base Method – Below Base 20–90",
    titleJa: "基準法：20〜90より下",
    sutraSa: "Nikhilam · sub-base",
    sutraEn: "Sub-base multiples of 10",
    sutraEnJa: "10の倍数のサブベース",
    blurb: "Sub-base = the tens digit × 10 (e.g. 20, 30 … 90). Cross-subtract, then × the sub-base tens → left. Multiply deficiencies → right.",
    blurbJa: "準基準 ＝ 十の位 × 10（20、30…90）。たすきに引いて、準基準の十の位をかける → 左。不足分どうしをかける → 右。",
    methodTitle: "Steps",
    methodTitleJa: "手順",
    steps: [
      "Pick the sub-base: the tens digit × 10.",
      "Find each number's deficiency from the sub-base.",
      "Cross-subtract, then multiply by the sub-base's tens digit → left part.",
      "Multiply the two deficiencies → right part.",
    ],
    stepsJa: [
      "サブベースを決める：十の位×10。",
      "サブベースからの不足を求める。",
      "斜めに引き、サブベースの十の位をかける→左の部分。",
      "2つの不足をかける→右の部分。",
    ],
    example: () => ({ b: 20, a: 19, c: 16 }),
    example2: () => ({ b: 80, a: 76, c: 77 }),
    exSteps: (ex, lang) => {
      const b = ex.b as number, a = ex.a as number, c = ex.c as number;
      const t = b / 10, da = a - b, dc = c - b;
      const left = (a + dc) * t;
      if (lang === "ja")
        return [
          [`${a} × ${c}`, `基準 ${b}`],
          [`不足: ${da} と ${dc}`, `斜め: ${a} ${dc} = ${a + dc}`],
          [`左: ${a + dc} × ${t}`, `= ${left}`],
          [`右: ${da} × ${dc}`, `= ${da * dc}  →  ${a * c}`],
        ];
      return [
        [`${a} × ${c}`, `base ${b}`],
        [`deficiencies: ${da} and ${dc}`, `cross: ${a} ${dc} = ${a + dc}`],
        [`left: ${a + dc} × ${t}`, `= ${left}`],
        [`right: ${da} × ${dc}`, `= ${da * dc}  →  ${a * c}`],
      ];
    },
    gen: (diff) => {
      const t = diff === "easy" ? 2 : ri(2, diff === "medium" ? 5 : 9);
      const b = t * 10;
      const a = b - ri(1, 4), c = b - ri(1, 4);
      return { prompt: `${a} × ${c}`, answer: a * c };
    },
  },
  {
    id: "baseAbove20to90",
    icon: "✕",
    grad: ["#2FA8E0", "#5A4BFF"],
    illus: "grid",
    title: "Base Method – Above Base 20–90",
    titleJa: "基準法：20〜90より上",
    sutraSa: "Nikhilam · sub-base",
    sutraEn: "Sub-base multiples of 10",
    sutraEnJa: "10の倍数のサブベース",
    blurb: "Sub-base = the tens digit × 10. Find each surplus over it. Cross-add, then × the sub-base tens → left. Multiply surpluses → right.",
    blurbJa: "準基準 ＝ 十の位 × 10。それぞれの数が準基準をこえた分を求める。たすきにたして、準基準の十の位をかける → 左。こえた分どうしをかける → 右。",
    methodTitle: "Steps",
    methodTitleJa: "手順",
    steps: [
      "Pick the sub-base: the tens digit × 10.",
      "Find each number's surplus over the sub-base.",
      "Cross-add, then multiply by the sub-base's tens digit → left part.",
      "Multiply the two surpluses → right part.",
    ],
    stepsJa: [
      "サブベースを決める：十の位×10。",
      "サブベースからの余りを求める。",
      "斜めに足し、サブベースの十の位をかける→左の部分。",
      "2つの余りをかける→右の部分。",
    ],
    example: () => ({ b: 20, a: 23, c: 24 }),
    example2: () => ({ b: 70, a: 72, c: 75 }),
    exSteps: (ex, lang) => {
      const b = ex.b as number, a = ex.a as number, c = ex.c as number;
      const t = b / 10, sa = a - b, sc = c - b;
      const left = (a + sc) * t;
      if (lang === "ja")
        return [
          [`${a} × ${c}`, `基準 ${b}`],
          [`余り: +${sa} と +${sc}`, `斜め: ${a} + ${sc} = ${a + sc}`],
          [`左: ${a + sc} × ${t}`, `= ${left}`],
          [`右: ${sa} × ${sc}`, `= ${sa * sc}  →  ${a * c}`],
        ];
      return [
        [`${a} × ${c}`, `base ${b}`],
        [`surpluses: +${sa} and +${sc}`, `cross: ${a} + ${sc} = ${a + sc}`],
        [`left: ${a + sc} × ${t}`, `= ${left}`],
        [`right: ${sa} × ${sc}`, `= ${sa * sc}  →  ${a * c}`],
      ];
    },
    gen: (diff) => {
      const t = diff === "easy" ? 2 : ri(2, diff === "medium" ? 5 : 9);
      const b = t * 10;
      const a = b + ri(1, 4), c = b + ri(1, 4);
      return { prompt: `${a} × ${c}`, answer: a * c };
    },
  },
  /* ---------- World 7 · duplex squares ---------- */
  {
    id: "duplexSquare",
    icon: "²",
    grad: ["#D89B00", "#FFCC00"],
    illus: "squaregrid",
    title: "Square by Duplex Method",
    titleJa: "デュープレックス法の2乗",
    sutraSa: "Dvandva Yoga · duplex",
    sutraEn: "(ab)² = D(a) | D(ab) | D(b)",
    sutraEnJa: "(ab)² = D(a) | D(ab) | D(b)",
    blurb: "D(a) = a²\nD(ab) = 2ab\nD(abc) = 2ac + b²\n2-digit: (ab)² = D(a) | D(ab) | D(b)\n3-digit: (abc)² = D(a) | D(ab) | D(abc) | D(bc) | D(c)\nBalance when 2 or more digits appear.",
    blurbJa: "D(a) = a²\nD(ab) = 2ab\nD(abc) = 2ac + b²\n2桁：(ab)² = D(a) | D(ab) | D(b)\n3桁：(abc)² = D(a) | D(ab) | D(abc) | D(bc) | D(c)\n2桁以上になったらバランスする。",
    methodTitle: "Duplex (D) definitions",
    methodTitleJa: "デュープレックス（D）の定義",
    steps: [
      "D(a) = a², D(ab) = 2ab, D(abc) = 2ac + b².",
      "For a 2-digit number: D(a) | D(ab) | D(b).",
      "For a 3-digit number: D(a) | D(ab) | D(abc) | D(bc) | D(c).",
      "Balance: keep one digit per part, carrying the rest left.",
    ],
    stepsJa: [
      "D(a) = a²、D(ab) = 2ab、D(abc) = 2ac + b²。",
      "2桁の数：D(a) | D(ab) | D(b)。",
      "3桁の数：D(a) | D(ab) | D(abc) | D(bc) | D(c)。",
      "各部分が1桁になるように繰り上げる。",
    ],
    example: () => ({ a: 5, b: 6 }),
    exSteps: (ex, lang) => {
      const a = ex.a as number, b = ex.b as number;
      const n = a * 10 + b;
      if (lang === "ja")
        return [
          [`${n}²`, ""],
          [`D(${a}) = ${a * a}`, `D(${a}${b}) = 2×${a}×${b} = ${2 * a * b}`],
          [`D(${b}) = ${b * b}`, "並べる"],
          ["整える", `${n * n}`],
        ];
      return [
        [`${n}²`, ""],
        [`D(${a}) = ${a * a}`, `D(${a}${b}) = 2×${a}×${b} = ${2 * a * b}`],
        [`D(${b}) = ${b * b}`, "lay side by side"],
        ["balance", `${n * n}`],
      ];
    },
    gen: (diff) => {
      const n = diff === "easy" ? ri(11, 39) : diff === "medium" ? ri(31, 69) : ri(61, 99);
      return { prompt: `${n}²`, answer: n * n };
    },
  },
  /* ---------- from "more VM topics" (Nov 2026) ---------- */
  {
    id: "mult99",
    icon: "✕",
    grad: ["#1D6260", "#4DB6AC"],
    illus: "loop",
    title: "Multiplying by 99, 999, …",
    titleJa: "99・999…をかける",
    sutraSa: "Ekanyūnena Pūrvena · Nikhilam",
    sutraEn: "One less than the one before · All from 9 and the last from 10",
    sutraEnJa: "前の数より1少なく・すべて9から、最後は10から",
    pattern: "The multiplier is all 9s, with as many 9s as the other number has digits: 47 × 99, 538 × 999, 6724 × 9999.",
    patternJa: "かける数が9だけでできていて、9の数ともう一方の数のケタ数が同じとき：47 × 99、538 × 999、6724 × 9999。",
    blurb: "The answer comes in two parts.\n\nLeft part: the number minus 1.\n\nRight part: take each digit of the number from 9, and the last digit from 10.",
    blurbJa: "答えは2つの部分でできます。\n\n左：その数から1を引く。\n\n右：その数の各ケタを9から引き、最後のケタだけ10から引く。",
    steps: [
      "Take 1 away from the number. This is the left part.",
      "Take each digit of the number from 9, but the last digit from 10. This is the right part.",
      "Write the left part, then the right part. That's the answer!",
    ],
    stepsJa: [
      "その数から1を引く。これが左の部分。",
      "その数の各ケタを9から引く。最後のケタだけは10から引く。これが右の部分。",
      "左の部分のあとに右の部分を書けば、答えのできあがり！",
    ],
    example: () => ({ n: 47 }),
    example2: () => ({ n: 53276 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number, s = String(n), k = s.length;
      const m = Number("9".repeat(k));
      const left = n - 1;
      const digs = s.split("").map(Number);
      const right = digs.map((d, i) => (i === k - 1 ? 10 - d : 9 - d));
      const how = digs.map((d, i) => (i === k - 1 ? `10−${d}` : `9−${d}`)).join(", ");
      if (lang === "ja")
        return [
          [`${n} × ${m}`, "="],
          [`左：${n} − 1`, `${left}`],
          [`右：${how}`, right.join("")],
          ["ならべる", `${left} | ${right.join("")}  →  ${n * m}`],
        ];
      return [
        [`${n} × ${m}`, "="],
        [`left: ${n} − 1`, `${left}`],
        [`right: ${how}`, right.join("")],
        ["put together", `${left} | ${right.join("")}  →  ${n * m}`],
      ];
    },
    tip: "No multiplying at all, just take away!",
    tipJa: "かけ算なし、引き算だけ！",
    gen: (diff) => {
      /* a last digit of 0 has no single-digit "from 10" partner, so the rule needs one */
      let n: number;
      do {
        n = diff === "easy" ? ri(11, 99) : diff === "medium" ? ri(101, 999) : ri(1001, 9999);
      } while (n % 10 === 0);
      const m = Number("9".repeat(String(n).length));
      return { prompt: `${n} × ${m}`, answer: n * m };
    },
  },
  {
    id: "divDouble",
    icon: "➗",
    grad: ["#EF6C00", "#FFB74D"],
    illus: "ladder",
    title: "Dividing by 5, 50, 25, 125",
    titleJa: "5・50・25・125でわる",
    sutraSa: "Ānurūpyeṇa",
    sutraEn: "Proportionately · doubling",
    sutraEnJa: "比例して・2倍にする",
    pattern: "Dividing by 5, 50, 25 or 125. Dividing by 10, 100 or 1000 is easy, so turn the hard division into one of those.",
    patternJa: "5・50・25・125でわるとき。10・100・1000でわるのはかんたんなので、むずかしいわり算をそれに変えます。",
    blurb: "Double the number, then divide by 10, 100 or 1000.\n\n÷ 5: double once, ÷ 10.\n\n÷ 50: double once, ÷ 100.\n\n÷ 25: double twice, ÷ 100.\n\n÷ 125: double three times, ÷ 1000.",
    blurbJa: "数を2倍にしてから、10・100・1000でわります。\n\n÷5：1回2倍して÷10。\n\n÷50：1回2倍して÷100。\n\n÷25：2回2倍して÷100。\n\n÷125：3回2倍して÷1000。",
    steps: [
      "÷ 5: double the number once, then ÷ 10.",
      "÷ 50: double the number once, then ÷ 100.",
      "÷ 25: double the number twice, then ÷ 100.",
      "÷ 125: double the number three times, then ÷ 1000.",
    ],
    stepsJa: [
      "÷5：数を1回2倍して、÷10。",
      "÷50：数を1回2倍して、÷100。",
      "÷25：数を2回2倍して、÷100。",
      "÷125：数を3回2倍して、÷1000。",
    ],
    example: () => ({ n: 460, d: 5 }),
    example2: () => ({ n: 425, d: 25 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number, d = ex.d as number;
      const times = d === 125 ? 3 : d === 25 ? 2 : 1;
      const by = d === 5 ? 10 : d === 125 ? 1000 : 100;
      const chain = [n];
      for (let i = 0; i < times; i++) chain.push(chain[chain.length - 1] * 2);
      const big = chain[chain.length - 1];
      const ans = big / by;
      if (lang === "ja")
        return [
          [`${n} ÷ ${d}`, "="],
          [times === 1 ? "2倍にする" : `${times}回2倍にする`, chain.join(" → ")],
          [`÷ ${by}`, `${big} ÷ ${by} = ${ans}`],
          ["答え", `${n} ÷ ${d} = ${ans}`],
        ];
      return [
        [`${n} ÷ ${d}`, "="],
        [times === 1 ? "double it" : `double it ${times === 2 ? "twice" : "three times"}`, chain.join(" → ")],
        [`÷ ${by}`, `${big} ÷ ${by} = ${ans}`],
        ["answer", `${n} ÷ ${d} = ${ans}`],
      ];
    },
    tip: "Dividing by 10, 100 and 1000 is easy, isn't it?",
    tipJa: "10・100・1000でわるのはかんたんだね！",
    gen: (diff, stage) => {
      /* stages 1–4 each practise one divisor; stage 5 and the games mix them.
         Only whole-number answers, so the answer pad never needs a decimal point. */
      const d = stage && stage <= 4 ? [5, 50, 25, 125][stage - 1] : [5, 50, 25, 125][ri(0, 3)];
      const q = d === 5 ? (diff === "easy" ? ri(6, 40) : diff === "medium" ? ri(41, 199) : ri(200, 999))
        : d === 50 ? (diff === "easy" ? ri(2, 20) : diff === "medium" ? ri(21, 99) : ri(100, 400))
        : d === 25 ? (diff === "easy" ? ri(3, 30) : diff === "medium" ? ri(31, 99) : ri(100, 400))
        : (diff === "easy" ? ri(2, 12) : diff === "medium" ? ri(13, 60) : ri(61, 200));
      return { prompt: `${q * d} ÷ ${d}`, answer: q };
    },
  },
  {
    id: "divHalve",
    icon: "➗",
    grad: ["#6A3FD1", "#B39DDB"],
    illus: "ladder",
    title: "Dividing by 4, 8, 16",
    titleJa: "4・8・16でわる",
    sutraSa: "Ānurūpyeṇa",
    sutraEn: "Proportionately · halving",
    sutraEnJa: "比例して・半分にする",
    pattern: "Dividing by 4, 8 or 16. Halving is easy, so halve again and again instead of dividing.",
    patternJa: "4・8・16でわるとき。半分にするのはかんたんなので、わり算のかわりに何回か半分にします。",
    blurb: "Halving is the same as dividing by 2.\n\n÷ 4: halve twice.\n\n÷ 8: halve three times.\n\n÷ 16: halve four times.\n\nTo halve a big number, halve each part and add: half of 254 = 100 + 25 + 2 = 127.",
    blurbJa: "半分にするのは÷2と同じです。\n\n÷4：2回半分。\n\n÷8：3回半分。\n\n÷16：4回半分。\n\n大きな数は、部分ごとに半分にしてたします：254の半分 = 100 + 25 + 2 = 127。",
    steps: [
      "÷ 4: halve the number twice.",
      "÷ 8: halve the number three times.",
      "÷ 16: halve the number four times.",
      "Big number? Split it into parts, halve each part, then add.",
    ],
    stepsJa: [
      "÷4：数を2回半分にする。",
      "÷8：数を3回半分にする。",
      "÷16：数を4回半分にする。",
      "大きな数は、部分に分けてそれぞれ半分にし、たす。",
    ],
    example: () => ({ n: 1000, d: 8 }),
    example2: () => ({ n: 4240, d: 16 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number, d = ex.d as number;
      const times = d === 16 ? 4 : d === 8 ? 3 : 2;
      const chain = [n];
      for (let i = 0; i < times; i++) chain.push(chain[chain.length - 1] / 2);
      const ans = chain[chain.length - 1];
      const rows: ExStep[] = [[`${n} ÷ ${d}`, "="]];
      for (let i = 1; i < chain.length; i++)
        rows.push([lang === "ja" ? `${i}回目の半分` : `halve (${i})`, `${chain[i - 1]} → ${chain[i]}`]);
      rows.push([lang === "ja" ? "答え" : "answer", `${n} ÷ ${d} = ${ans}`]);
      return rows;
    },
    tip: "Halve, halve, halve. That's ÷ 8!",
    tipJa: "半分、半分、半分。これで÷8！",
    gen: (diff, stage) => {
      /* stages 1–2 ÷ 4, 3–4 ÷ 8, stage 5 ÷ 16; the games mix all three */
      const d = stage ? (stage <= 2 ? 4 : stage <= 4 ? 8 : 16) : [4, 8, 16][ri(0, 2)];
      const q = diff === "easy" ? ri(6, 40) : diff === "medium" ? ri(41, 150) : ri(151, 500);
      return { prompt: `${q * d} ÷ ${d}`, answer: q };
    },
  },
  {
    id: "multHalve",
    icon: "✕",
    grad: ["#C2185B", "#F48FB1"],
    illus: "grid",
    title: "Multiplying by 5, 50, 25, 125",
    titleJa: "5・50・25・125をかける",
    sutraSa: "Ānurūpyeṇa",
    sutraEn: "Proportionately · halving",
    sutraEnJa: "比例して・半分にする",
    pattern: "Multiplying by 5, 50, 25 or 125. Multiplying by 10, 100 or 1000 is easy, so do that first, then halve.",
    patternJa: "5・50・25・125をかけるとき。10・100・1000をかけるのはかんたんなので、先にそれをかけてから半分にします。",
    blurb: "Multiply by 10, 100 or 1000, then halve.\n\n× 5: × 10, halve once.\n\n× 50: × 100, halve once.\n\n× 25: × 100, halve twice.\n\n× 125: × 1000, halve three times.",
    blurbJa: "10・100・1000をかけてから半分にします。\n\n×5：×10して1回半分。\n\n×50：×100して1回半分。\n\n×25：×100して2回半分。\n\n×125：×1000して3回半分。",
    steps: [
      "× 5: multiply by 10, then halve once.",
      "× 50: multiply by 100, then halve once.",
      "× 25: multiply by 100, then halve twice.",
      "× 125: multiply by 1000, then halve three times.",
    ],
    stepsJa: [
      "×5：10をかけて、1回半分にする。",
      "×50：100をかけて、1回半分にする。",
      "×25：100をかけて、2回半分にする。",
      "×125：1000をかけて、3回半分にする。",
    ],
    example: () => ({ n: 36, m: 5 }),
    example2: () => ({ n: 76, m: 25 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number, m = ex.m as number;
      const by = m === 5 ? 10 : m === 125 ? 1000 : 100;
      const times = m === 125 ? 3 : m === 25 ? 2 : 1;
      const chain = [n * by];
      for (let i = 0; i < times; i++) chain.push(chain[chain.length - 1] / 2);
      const ans = chain[chain.length - 1];
      if (lang === "ja")
        return [
          [`${n} × ${m}`, "="],
          [`× ${by}`, `${n} × ${by} = ${n * by}`],
          [times === 1 ? "半分にする" : `${times}回半分にする`, chain.join(" → ")],
          ["答え", `${n} × ${m} = ${ans}`],
        ];
      return [
        [`${n} × ${m}`, "="],
        [`× ${by}`, `${n} × ${by} = ${n * by}`],
        [times === 1 ? "halve it" : `halve it ${times === 2 ? "twice" : "three times"}`, chain.join(" → ")],
        ["answer", `${n} × ${m} = ${ans}`],
      ];
    },
    tip: "Multiplying by 10, 100 and 1000 is easy!",
    tipJa: "10・100・1000をかけるのはかんたん！",
    gen: (diff, stage) => {
      /* stages 1–4 each practise one multiplier; stage 5 and the games mix them */
      const m = stage && stage <= 4 ? [5, 50, 25, 125][stage - 1] : [5, 50, 25, 125][ri(0, 3)];
      const n = m === 125
        ? (diff === "easy" ? ri(2, 16) : diff === "medium" ? ri(17, 99) : ri(100, 800))
        : diff === "easy" ? ri(12, 48) : diff === "medium" ? ri(49, 199) : ri(200, 999);
      return { prompt: `${n} × ${m}`, answer: n * m };
    },
  },
  {
    id: "multDouble",
    icon: "✕",
    grad: ["#E65100", "#FFB74D"],
    illus: "ladder",
    title: "Doubling: Multiplying by 4, 8, 16",
    titleJa: "2倍：4・8・16をかける",
    sutraSa: "Ānurūpyeṇa",
    sutraEn: "Proportionately · doubling",
    sutraEnJa: "比例して・2倍にする",
    pattern: "Multiplying by 4, 8 or 16. Doubling is easy, so double again and again instead of multiplying.",
    patternJa: "4・8・16をかけるとき。2倍にするのはかんたんなので、かけ算のかわりに何回か2倍にします。",
    blurb: "Doubling means adding a number to itself, the same as × 2.\n\n× 4: double twice.\n\n× 8: double three times.\n\n× 16: double four times.\n\nTo double a big number, double each part and add: double 76 = 140 + 12 = 152.",
    blurbJa: "2倍にするのは、同じ数をたすこと（×2と同じ）です。\n\n×4：2回2倍。\n\n×8：3回2倍。\n\n×16：4回2倍。\n\n大きな数は、部分ごとに2倍にしてたします：76の2倍 = 140 + 12 = 152。",
    steps: [
      "× 4: double the number twice.",
      "× 8: double the number three times.",
      "× 16: double the number four times.",
      "Big number? Split it into parts, double each part, then add.",
    ],
    stepsJa: [
      "×4：数を2回2倍にする。",
      "×8：数を3回2倍にする。",
      "×16：数を4回2倍にする。",
      "大きな数は、部分に分けてそれぞれ2倍にし、たす。",
    ],
    example: () => ({ n: 45, m: 4 }),
    example2: () => ({ n: 36, m: 8 }),
    exSteps: (ex, lang) => {
      const n = ex.n as number, m = ex.m as number;
      const rows: ExStep[] = [[`${n} × ${m}`, "="]];
      for (let i = 1, v = n; i < m; i *= 2, v *= 2)
        rows.push([lang === "ja" ? `${Math.log2(i) + 1}回目の2倍` : `double (${Math.log2(i) + 1})`, `${v} → ${v * 2}`]);
      rows.push([lang === "ja" ? "答え" : "answer", `${n} × ${m} = ${n * m}`]);
      return rows;
    },
    tip: "Double, double, double. That's × 8!",
    tipJa: "2倍、2倍、2倍。これで×8！",
    gen: (diff, stage) => {
      /* stages 1–2 × 4, 3–4 × 8, stage 5 × 16; the games mix all three */
      const m = stage ? (stage <= 2 ? 4 : stage <= 4 ? 8 : 16) : [4, 8, 16][ri(0, 2)];
      const n = m === 16
        ? (diff === "easy" ? ri(11, 40) : diff === "medium" ? ri(41, 99) : ri(101, 250))
        : diff === "easy" ? ri(12, 49) : diff === "medium" ? ri(51, 99) : ri(101, 250);
      return { prompt: `${n} × ${m}`, answer: n * m };
    },
  },
  /* ---------- World 8 · designs with the digit sum (p204–209) ---------- */
  {
    id: "dsCircle",
    draws: true,
    icon: "✶",
    grad: ["#D63A3A", "#7B3FA0"],
    illus: "loop",
    title: "Design with Digit Sum in a Circle",
    titleJa: "9点の円で描く数字和のデザイン",
    sutraSa: "Design · 9-Point Circle",
    sutraEn: "Plot each Digit Sum, join in order",
    sutraEnJa: "数字和を円に印して、順につなぐ",
    blurb: "Write out a multiplication table and find each answer's Digit Sum (DS).\nMark each DS on the 9-Point Circle and join the points in order.\nTables that add to 9 draw the same shape, mirrored: 1 & 8 make rings, 2 & 7 make stars, 4 & 5 make sharper stars, 3 & 6 make triangles. The table of 9 stays on a single point.",
    blurbJa: "かけ算の九九を書き、それぞれの答えの数字和（DS）を求める。\nDSを9点の円に印して、順番に線でつなぐ。\nたして9になる段どうしは、同じ形の鏡うつし：1と8はリング、2と7は星、4と5はするどい星、3と6は三角形。9の段は1つの点にとどまる。",
    methodTitle: "How it works",
    methodTitleJa: "やり方",
    steps: [
      "Write the table: 7 × 1, 7 × 2, … 7 × 10.",
      "Find the Digit Sum of every answer.",
      "Mark each Digit Sum on the 9-Point Circle.",
      "Join the points in order and a design appears.",
    ],
    stepsJa: [
      "九九を書く：7 × 1、7 × 2、… 7 × 10。",
      "それぞれの答えの数字和を求める。",
      "数字和を9点の円に印す。",
      "順番に線でつなぐと、デザインがあらわれる。",
    ],
    example: () => ({ t: 7 }),
    example2: () => ({ t: 2 }),
    exSteps: (ex, lang) => {
      const t = ex.t as number;
      const ds = Array.from({ length: 10 }, (_, i) => 1 + ((t * (i + 1) - 1) % 9));
      return [
        [lang === "ja" ? `${t}の段の数字和` : `DS of the ${t} times table`, ""],
        [lang === "ja" ? "数字和" : "digit sums", ds.join(" → ")],
      ];
    },
    tip: "Work out every Digit Sum in your head!",
    tipJa: "数字和は 頭の中で 出そう！",
    gen: (diff, stage) => {
      /* Every question of a stage: the player draws the design (pp.205–206). The
         tables come out of a shuffled bag of 1–9, so no table repeats until
         every one has been drawn. Stages 1–2 show each step of the table with
         its product; from stage 3 no step is shown — the player writes the
         table and finds every Digit Sum themselves (the first two steps of
         the lesson's method). */
      if (stage) {
        const t = bagPick(circleBag, [1, 2, 3, 4, 5, 6, 7, 8, 9], circleLast);
        return { prompt: `DS(${t} × 1…10)`, answer: t, draw: { t, shape: "circle", hint: stage <= 2 } };
      }
      /* Elsewhere (Blitz, daily) it is one step of a table. Hard uses a two-digit
         table, whose digit sum draws the same shape as its one-digit twin. */
      const t = diff === "hard" ? ri(11, 29) : ri(2, 9);
      const k = diff === "easy" ? ri(1, 10) : diff === "medium" ? ri(11, 30) : ri(2, 12);
      const p = t * k;
      return { prompt: `DS(${t} × ${k})`, answer: 1 + ((p - 1) % 9), visual: { kind: "circle", t, k } };
    },
  },
  {
    id: "dsSquare",
    draws: true,
    icon: "▦",
    grad: ["#2A5BC9", "#00849A"],
    illus: "squaregrid",
    title: "Design with Digit Sum in a Square",
    titleJa: "四角の中の数字和デザイン",
    sutraSa: "Design · Digit-Sum Square",
    sutraEn: "Colour or join the same digit",
    sutraEnJa: "同じ数字をぬる・つなぐ",
    blurb: "Each box holds the Digit Sum of row × column, so every row is one table's digit sums.\nEvery row ends in 9, and the whole grid is symmetric about the diagonal.\nColour every box holding the same digit, or join them with lines, and a symmetric design appears.\nThe grid is also a key: DS(38 × 47) = DS(2 × 2) = 4.",
    blurbJa: "それぞれのマスは「行 × 列」の数字和。だから1行が1つの段の数字和になる。\nどの行も最後は9。表全体は対角線に対して対称。\n同じ数字のマスをぬる（または線でつなぐ）と、対称なデザインがあらわれる。\nこの表は早見表にもなる：DS(38 × 47) = DS(2 × 2) = 4。",
    methodTitle: "How it works",
    methodTitleJa: "やり方",
    steps: [
      "Fill each box with the Digit Sum of row × column.",
      "Pick one digit.",
      "Colour every box that holds it, or join them with straight lines.",
      "Each digit hides its own symmetric design.",
    ],
    stepsJa: [
      "各マスに「行 × 列」の数字和を書く。",
      "数字を1つ選ぶ。",
      "その数字のマスをすべてぬる（または直線でつなぐ）。",
      "数字ごとに、ちがう対称のデザインがかくれている。",
    ],
    example: () => ({ d: 8 }),
    exSteps: (ex, lang) => {
      const d = ex.d as number;
      const cells: string[] = [];
      for (let r = 1; r <= 9; r++) for (let c = 1; c <= 9; c++) if (1 + ((r * c - 1) % 9) === d) cells.push(`${r}×${c}`);
      return [
        [lang === "ja" ? `${d}のマス` : `boxes holding ${d}`, ""],
        [lang === "ja" ? "行×列" : "row × column", cells.join(", ")],
      ];
    },
    gen: (diff, stage) => {
      /* Every question of a stage: the player makes the design (pp.208–209): tap
         every box of one digit in the square. 9 is left out — it fills 21
         boxes. Stages 1–2 show the digit sums in the boxes; from stage 3 the
         boxes are blank, as in the circle lesson: the player works out
         row × column and its digit sum for every box themselves. */
      if (stage) {
        const t = bagPick(squareBag, [1, 2, 3, 4, 5, 6, 7, 8], squareLast);
        return { prompt: `DS = ${t}`, answer: t, draw: { t, shape: "square", hint: stage <= 2 } };
      }
      /* Easy reads a box off the grid. Above that the grid is used as a key:
         reduce each number to its digit sum first, then look up the box. */
      if (diff === "easy") {
        const r = ri(1, 9), c = ri(1, 9);
        return { prompt: `DS(${r} × ${c})`, answer: 1 + ((r * c - 1) % 9), visual: { kind: "square", cell: [r, c] } };
      }
      const a = diff === "medium" ? ri(12, 99) : ri(101, 999);
      const b = ri(12, 99);
      return { prompt: `DS(${a} × ${b})`, answer: 1 + ((a * b - 1) % 9), visual: { kind: "square", key: true } };
    },
  },
];

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
);

export function gradCss(g: [string, string]) {
  return `linear-gradient(135deg,${g[0]},${g[1]})`;
}

/* ---- distractor generator (shared by all tap-based question modes) ---- */
export function makeDistractors(correct: number, howMany: number): number[] {
  /* A digit sum is one digit, so a decoy of 15 or −3 gives the answer away.
     9 and 0 are the same digit sum, so they are never offered together. */
  if (correct >= 0 && correct <= 9 && howMany <= 8) {
    const digits = (correct === 9 ? [1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8]).filter((d) => d !== correct);
    for (let i = digits.length - 1; i > 0; i--) {
      const j = ri(0, i);
      [digits[i], digits[j]] = [digits[j], digits[i]];
    }
    return digits.slice(0, howMany);
  }
  const pool = new Set<number>();
  let tries = 0;
  while (pool.size < howMany && tries < 60) {
    tries++;
    const strategy = ri(0, 3);
    let d: number;
    if (strategy === 0) d = correct + ri(1, 9) * (Math.random() < 0.5 ? 1 : -1);
    else if (strategy === 1) d = correct + ri(1, 3) * 10 * (Math.random() < 0.5 ? 1 : -1);
    else if (strategy === 2) {
      const s = String(Math.abs(correct));
      if (s.length >= 2) {
        const arr = s.split("");
        const i = ri(0, arr.length - 2);
        [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
        d = parseInt(arr.join(""), 10) * (correct < 0 ? -1 : 1);
      } else d = correct + ri(1, 5);
    } else d = correct + ri(-20, 20);
    if (d !== correct && !pool.has(d)) pool.add(d);
  }
  let offset = 1;
  while (pool.size < howMany) {
    if (correct + offset !== correct && !pool.has(correct + offset)) pool.add(correct + offset);
    offset++;
  }
  return Array.from(pool).slice(0, howMany);
}

export const STAGE_COUNT = 5;
/* How many topics a guest (no account) can play; the rest open with a free
   account. Shared by the app and by the server's guest-progress import. */
export const GUEST_TOPICS = 2;
export const STAGE_DIFF: Difficulty[] = ["easy", "easy", "medium", "medium", "hard"];
export const QUESTIONS_PER_STAGE = 5;
export const PASS_THRESHOLD = 3;

/* The ladder has to reach as far as the content does. With 36 topics a full
   clear is worth about 22,800 gems — level 153 — so stopping at 12 left everyone
   a Grandmaster for the whole of Worlds 4 to 8. The upper names follow the
   book's own worlds. */
export const RANKS: [number, string][] = [
  [1, "Newcomer"],
  [3, "Apprentice"],
  [5, "Ganitin"],
  [8, "Sutra Sādhaka"],
  [12, "Vedic Scholar"],
  [20, "Base Master"],
  [32, "Crosswise Adept"],
  [48, "Vinculum Keeper"],
  [70, "Flag Bearer"],
  [100, "Dhvajāṅka"],
  [999, "Grandmaster"],
];
export function rankFor(level: number) {
  for (let i = 0; i < RANKS.length; i++) {
    if (level < RANKS[i][0]) return RANKS[Math.max(0, i - 1)][1];
  }
  return RANKS[RANKS.length - 1][1];
}

export const RANKS_JA: Record<string, string> = {
  Newcomer: "初心者",
  Apprentice: "見習い",
  Ganitin: "ガニティン",
  "Sutra Sādhaka": "スートラ修行者",
  "Vedic Scholar": "インド式数学の学者",
  "Base Master": "基準法の達人",
  "Crosswise Adept": "たすきがけの達人",
  "Vinculum Keeper": "ヴィンキュラムの守り手",
  "Flag Bearer": "旗の使い手",
  "Dhvajāṅka": "ドゥヴァジャンカ",
  Grandmaster: "グランドマスター",
};

/* ---------- Number Blitz eligibility ----------
   Blitz is mental arithmetic against a clock with four options to compare, so a
   question has to be answerable in a few seconds and its answer small enough to
   hold in your head. Measured across 40 samples per difficulty:

     mult12to19, mult111  — excluded by request
     balancing        348084  at medium — several steps, not mental
     squareStart5     357604  at medium — 3-digit squares
     baseAbove100      12320  at medium — one step, but 5-digit answers to compare

   Two are capped rather than dropped, because their easy form is the classic
   mental trick and only the larger variants run away:

     square5           95² = 9025   mental  |  115² = 13225   not
     specialMult1      96×94 = 9024 mental  |  238×232 = 55216 not

   A topic absent from this map is allowed at every difficulty. */
export const BLITZ_MAX_DIFF: Record<string, Difficulty | null> = {
  mult12to19: null,
  mult111: null,
  balancing: "easy",
  squareStart5: null,
  baseAbove100: null,
  square5: "easy",
  specialMult1: "easy",

  /* World 7 and 8 additions. Duplex squares are multi-step long-multiplication —
     real work on paper, not something to do against a five-second clock. The
     sub-base multiplications stay in at their easy form, where 19 x 16 is a
     genuine one-step sutra, and are capped above that. */
  duplexSquare: null,
  /* Three-digit times two-digit is too much to reduce in five seconds. */
  dsSquare: "medium",
  baseBelow20to90: "easy",
  baseAbove20to90: "easy",
};

export const BLITZ_TOPICS: Topic[] = TOPICS.filter((t) => BLITZ_MAX_DIFF[t.id] !== null);

const DIFF_ORDER: Difficulty[] = ["easy", "medium", "hard"];

/* Clamps a requested difficulty to what this topic may show in Blitz. */
export function blitzDiff(topicId: string, want: Difficulty): Difficulty {
  const cap = BLITZ_MAX_DIFF[topicId];
  if (cap === undefined || cap === null) return want;
  return DIFF_ORDER.indexOf(want) <= DIFF_ORDER.indexOf(cap) ? want : cap;
}

/* ---------- Blitz levels ----------
   Chosen rather than ramped-into, so a child can practise at a pace that suits
   them instead of having to survive the easy tiers every run. Each level keeps
   its own best score. */
export type BlitzLevel = {
  id: number;
  icon: string;
  name: string;
  nameJa: string;
  blurb: string;
  blurbJa: string;
  /* difficulties this level draws from, cycled as the score climbs */
  ladder: Difficulty[];
  /* answers per step up the ladder; 0 means it never climbs */
  step: number;
  startMs: number;
  minMs: number;
  decayMs: number;
};

export const BLITZ_LEVELS: BlitzLevel[] = [
  {
    id: 1,
    icon: "🌱",
    name: "Warm-up",
    nameJa: "ウォームアップ",
    blurb: "Easy questions, generous clock.",
    blurbJa: "やさしい問題、たっぷり時間。",
    ladder: ["easy"],
    step: 0,
    startMs: 11000,
    minMs: 7000,
    decayMs: 80,
  },
  {
    id: 2,
    icon: "⚡",
    name: "Steady",
    nameJa: "スタンダード",
    blurb: "Easy, then medium once you're going.",
    blurbJa: "やさしい問題から、だんだん中級へ。",
    ladder: ["easy", "easy", "medium"],
    step: 8,
    startMs: 9000,
    minMs: 4500,
    decayMs: 120,
  },
  {
    id: 3,
    icon: "🔥",
    name: "Quick",
    nameJa: "クイック",
    blurb: "Medium from the first question.",
    blurbJa: "最初から中級。",
    ladder: ["medium"],
    step: 0,
    startMs: 7500,
    minMs: 4000,
    decayMs: 140,
  },
  {
    id: 4,
    icon: "👹",
    name: "Sharp",
    nameJa: "エキスパート",
    blurb: "Medium into hard, and a fast clock.",
    blurbJa: "中級から上級へ、時間も短め。",
    /* Eased: hard questions arrived every other question on a clock that was
       already near its floor, which made Sharp a wall rather than a step up
       from Quick. Two mediums per hard, a later climb, and a slower decay to
       a higher floor — still the hardest level, but winnable. */
    ladder: ["medium", "medium", "hard"],
    step: 8,
    startMs: 7500,
    minMs: 4200,
    decayMs: 130,
  },
];

/* ---------- Speed Quiz, hard week ----------
   From Silver league up, the second half of the league week (Thursday from
   00:00 UTC, which is 09:00 in Japan, until the Monday reset) the Speed Quiz
   gets harder: every question is one difficulty up (still capped by
   BLITZ_MAX_DIFF, so it stays mental), and the wrong options share the right
   answer's last two digits, so a glance at the units digit no longer picks
   the answer. */
export const BLITZ_HARD_MIN_TIER = 2;            /* Thunder Ninja (rankLeague.ts) */
export function blitzHardOn(tier: number | null | undefined, now = new Date()): boolean {
  if (tier === null || tier === undefined || tier < BLITZ_HARD_MIN_TIER) return false;
  return (now.getUTCDay() + 6) % 7 >= 3;          /* Monday = 0 … Thursday = 3 */
}
export function harderDiff(d: Difficulty): Difficulty {
  return d === "easy" ? "medium" : "hard";
}
/* Wrong options that agree with the answer in the units AND tens digit:
   3-digit-and-up answers move by hundreds (or a thousand); 2-digit answers
   can only keep the units digit, so they move by tens; a single digit (a
   digit sum) keeps the usual 1–9 decoys. Every decoy keeps the answer's
   number of digits, so length doesn't give it away either. */
export function closeDistractors(correct: number, howMany: number): number[] {
  const a = Math.abs(correct), len = String(a).length, sign = correct < 0 ? -1 : 1;
  if (a < 10) return makeDistractors(correct, howMany);
  const steps = a >= 1000 ? [100, 200, 300, 1000, 400, 500] : a >= 100 ? [100, 200, 300, 400, 500, 600] : [10, 20, 30, 40, 50, 60];
  const cands: number[] = [];
  for (const st of steps) for (const sg of [1, -1]) {
    const d = a + sg * st;
    if (d > 0 && String(d).length === len && d !== a) cands.push(d * sign);
  }
  for (let i = cands.length - 1; i > 0; i--) { const j = ri(0, i); [cands[i], cands[j]] = [cands[j], cands[i]]; }
  const out = [...new Set(cands)].slice(0, howMany);
  /* (never short in practice; topped up the usual way just in case) */
  return out.length >= howMany ? out : [...out, ...makeDistractors(correct, howMany - out.length).filter((x) => !out.includes(x))].slice(0, howMany);
}

export function blitzLevel(id: number): BlitzLevel {
  return BLITZ_LEVELS.find((l) => l.id === id) ?? BLITZ_LEVELS[1];
}
