/* ---------- 🧱 Slide Blocks ----------
   The wooden tray puzzle: blocks in a square tray with one gap, slid into
   place without lifting any. Two games on the same blocks:

     numbers   put 1, 2, 3… in order, the gap at the bottom right
     pattern   make the black-and-wood picture. The bottom-right block is
               lifted out to make the gap, and drops back in at the end.

   Three modes: a 3×3 tray, a 4×4 tray mixed a little, a 4×4 tray mixed a lot.
   A tray is an array of block ids by square, 0 being the gap; block i belongs
   on square i − 1. Mixing is done with legal slides only, from the finished
   tray, so every puzzle can be solved. Pure functions, no drawing. */
export type SlideKind = "numbers" | "pattern";
export type SlideMode = 0 | 1 | 2;
export const SLIDE_MODES: { icon: string; en: string; ja: string; n: 3 | 4; mix: number }[] = [
  { icon: "🐣", en: "Easy", ja: "やさしい", n: 3, mix: 24 },
  { icon: "🧱", en: "Normal", ja: "ふつう", n: 4, mix: 45 },
  { icon: "🏆", en: "Hard", ja: "むずかしい", n: 4, mix: 400 },
];

/* A picture is one letter per block:
   "." wood, "#" black, or a black corner triangle: q top left, w top right,
   a bottom left, s bottom right. */
export type SlidePattern = { id: string; en: string; ja: string; rows: string[] };
export const SLIDE_PATTERNS: Record<3 | 4, SlidePattern[]> = {
  3: [
    { id: "diamond3", en: "Diamond", ja: "ダイヤ", rows: ["s#a", "###", "w#q"] },
    { id: "house3", en: "House", ja: "おうち", rows: ["s#a", "###", "#.#"] },
    { id: "arrow3", en: "Arrow", ja: "やじるし", rows: ["s#a", ".#.", ".#."] },
    { id: "bow3", en: "Ribbon", ja: "リボン", rows: ["a.s", "###", "q.w"] },
    { id: "hourglass3", en: "Hourglass", ja: "すなどけい", rows: ["w#q", ".#.", "s#a"] },
  ],
  4: [
    { id: "diamond", en: "Diamond", ja: "ダイヤ", rows: [".sa.", "s##a", "w##q", ".wq."] },
    { id: "heart", en: "Heart", ja: "ハート", rows: ["sasa", "####", "w##q", ".wq."] },
    { id: "star", en: "Star", ja: "ほし", rows: ["a..s", "w##q", "s##a", "q..w"] },
    { id: "crown", en: "Crown", ja: "おうかん", rows: ["a..s", "#as#", "####", "####"] },
    { id: "house", en: "House", ja: "おうち", rows: [".sa.", "s##a", "####", "#..#"] },
    { id: "tree", en: "Tree", ja: "き", rows: [".sa.", "s##a", "s##a", ".##."] },
    { id: "ribbon", en: "Ribbon", ja: "リボン", rows: ["a..s", "#as#", "#qw#", "q..w"] },
    { id: "boat", en: "Boat", ja: "ヨット", rows: [".s#.", "s##.", "####", "w##q"] },
    { id: "arrow", en: "Arrow", ja: "やじるし", rows: [".sa.", "s##a", ".##.", ".##."] },
    { id: "hourglass", en: "Hourglass", ja: "すなどけい", rows: ["w##q", ".wq.", ".sa.", "s##a"] },
  ],
};
export const faceOf = (p: SlidePattern, block: number) => p.rows.join("")[block - 1];

export const solvedTray = (n: number) => Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
/* the squares that shift when the block on `at` is pushed toward the gap, the
   one next to the gap first; [] when it is not in line with the gap */
export function slideLine(tray: number[], n: number, at: number): number[] {
  const gap = tray.indexOf(0);
  if (at === gap) return [];
  const sameRow = Math.floor(at / n) === Math.floor(gap / n), sameCol = at % n === gap % n;
  if (!sameRow && !sameCol) return [];
  const step = (sameRow ? 1 : n) * (at > gap ? 1 : -1);
  const out: number[] = [];
  for (let i = gap + step; ; i += step) { out.push(i); if (i === at) return out; }
}
export function slide(tray: number[], n: number, at: number): number[] {
  const next = [...tray];
  let gap = next.indexOf(0);
  for (const i of slideLine(tray, n, at)) { next[gap] = next[i]; next[i] = 0; gap = i; }
  return next;
}
/* the gap has to be home, and every other square has to look right: blocks
   with the same face can stand in for each other */
export function slideDone(tray: number[], pattern: SlidePattern | null): boolean {
  const last = tray.length - 1;
  return tray[last] === 0 && tray.slice(0, last).every((b, i) => (pattern ? faceOf(pattern, b) === faceOf(pattern, i + 1) : b === i + 1));
}
export function mixTray(n: number, mix: number, pattern: SlidePattern | null, rand: () => number = Math.random): number[] {
  for (;;) {
    let tray = solvedTray(n), back = -1;
    for (let k = 0; k < mix; k++) {
      const gap = tray.indexOf(0), r = Math.floor(gap / n), c = gap % n;
      const next = [r > 0 ? gap - n : -1, r < n - 1 ? gap + n : -1, c > 0 ? gap - 1 : -1, c < n - 1 ? gap + 1 : -1].filter((i) => i >= 0 && i !== back);
      back = gap;
      tray = slide(tray, n, next[Math.floor(rand() * next.length)]);
    }
    /* a mix that landed close to finished is no puzzle */
    const wrong = tray.filter((b, i) => b !== 0 && (pattern ? i === tray.length - 1 || faceOf(pattern, b) !== faceOf(pattern, i + 1) : b !== i + 1)).length;
    if (!slideDone(tray, pattern) && wrong >= n) return tray;
  }
}
