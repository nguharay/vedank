import { MORNINGS, DECOR, treeAge } from "@/lib/game/tree";

/* The drawing of my tree: one SVG worked out from how many mornings old it
   is, so there are no image files to download. The crown is drawn in tree
   units (trunk foot at 0,0, full size about 290 high) and scaled by age. */
const CROWN: [number, number, number][] = [
  [0, -190, 52], [-46, -166, 44], [46, -168, 44], [-26, -222, 42], [30, -225, 42], [-82, -152, 34], [84, -154, 34],
  [-70, -200, 36], [72, -203, 36], [0, -250, 36], [-38, -140, 30], [42, -140, 30], [-104, -178, 26], [106, -180, 26],
];
const FLOWERS: [number, number][] = [[-30, -206], [34, -184], [-76, -168], [78, -192], [6, -238], [-54, -220], [56, -226], [-8, -152], [96, -166], [-98, -170], [20, -204], [-40, -148]];
const FRUIT: [number, number][] = [[-66, -146], [24, -136], [80, -134], [-22, -184], [52, -190], [-84, -188], [0, -222]];
const KINDS = [
  { dark: "#2f8f4e", leaf: "#4fbf67", light: "#86e08c", flower: "#fff3b8", fruit: "🥭" },
  { dark: "#d9638f", leaf: "#f593b5", light: "#ffc4d8", flower: "#ffffff", fruit: "🍒" },
  { dark: "#d19a12", leaf: "#f5c542", light: "#ffe58a", flower: "#fff7d6", fruit: "🍐" },
];
const DRY = { dark: "#8a8449", leaf: "#b3a962", light: "#cfc88a" };
/* where presents go while the tree is still a sprout (scene units) */
const SPROUT_AT: [number, number][] = [[186, 338], [218, 352], [140, 300], [146, 352], [212, 290], [112, 342], [248, 346], [178, 262], [96, 300], [262, 302]];
const INK = "#1d1b33";
export type Sky = "dawn" | "day" | "dusk" | "night";
export const skyAt = (hour: number): Sky => (hour >= 4 && hour < 9 ? "dawn" : hour >= 9 && hour < 16 ? "day" : hour >= 16 && hour < 19 ? "dusk" : "night");
const SKIES: Record<Sky, [string, string, string]> = {
  dawn: ["#ffb88a", "#ffe9c9", "#ffd35c"], day: ["#7ccbff", "#e2f6ff", "#ffd93b"], dusk: ["#7a5cc9", "#ffb27d", "#ff8a4a"], night: ["#141a45", "#3a4387", "#fff3c9"],
};

export function TreeArt({ shown, sky, droop = false, decor = 0, fresh = false, mini = false }: {
  shown: number; sky: Sky; droop?: boolean; decor?: number; fresh?: boolean; mini?: boolean;
}) {
  const { no, age } = treeAge(shown);
  const kind = KINDS[no % KINDS.length];
  const c = droop ? { ...kind, ...DRY } : kind;
  const [top, low, sun] = SKIES[sky];
  const night = sky === "night";
  const s = age < 3 ? 0 : Math.min(1, 0.42 + 0.58 * Math.pow((age - 3) / 17, 0.85));
  const blobs = CROWN.slice(0, Math.min(CROWN.length, 3 + Math.floor(((age - 3) * 11) / 14)));
  const inCrown = ([x, y]: [number, number]) => blobs.some(([bx, by, r]) => Math.hypot(x - bx, y - by) < r);
  const X = (x: number) => 180 + x * s, Y = (y: number) => 350 + y * s;
  const id = `${mini ? "m" : "f"}-${sky}`;
  const isNew = (n: number) => (fresh && n === age ? " tr-new" : "");
  return (
    <svg className={`tree-art${droop ? " droop" : ""}`} viewBox={mini ? "40 40 280 350" : "0 0 360 420"} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`tsky-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={low} /></linearGradient>
        <linearGradient id={`tland-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={night ? "#3d7a58" : "#8fdc74"} /><stop offset="1" stopColor={night ? "#24533f" : "#58b553"} /></linearGradient>
      </defs>
      <rect width="360" height="420" fill={`url(#tsky-${id})`} />
      {night && [[40, 50], [92, 26], [150, 60], [228, 34], [318, 130], [26, 140], [256, 92], [336, 48]].map(([x, y], i) => <circle key={i} className="tr-star" cx={x} cy={y} r={i % 3 ? 1.7 : 2.6} fill="#fff" style={{ animationDelay: `${i * 0.35}s` }} />)}
      <circle cx="262" cy={sky === "day" ? 74 : sky === "night" ? 78 : 150} r="36" fill={sun} opacity=".28" />
      <circle cx="262" cy={sky === "day" ? 74 : sky === "night" ? 78 : 150} r="25" fill={sun} />
      {night && <circle cx="272" cy="70" r="21" fill={top} />}
      {age >= 27 && <g className={`tr-bow${isNew(27)}`} fill="none" strokeWidth="9" opacity={night ? 0.45 : 0.8}>
        {["#ff5d5d", "#ffa63d", "#ffe04a", "#5fd06a", "#4aa8ff", "#9a6bff"].map((k, i) => <path key={k} d={`M ${-6 + i * 9} 330 A ${186 - i * 9} ${226 - i * 9} 0 0 1 ${366 - i * 9} 330`} stroke={k} />)}
      </g>}
      {!night && <g className="tr-cloud" fill="#fff" opacity=".85"><ellipse cx="96" cy="148" rx="32" ry="12" /><circle cx="86" cy="140" r="14" /><circle cx="106" cy="137" r="17" /></g>}
      <path d="M0 330 Q 70 276 150 318 T 360 300 V 420 H 0 Z" fill={night ? "#2c5f4c" : "#b4e695"} />
      <path d="M0 356 Q 180 322 360 352 V 420 H 0 Z" fill={`url(#tland-${id})`} stroke={INK} strokeWidth="3" />
      <ellipse cx="180" cy="358" rx={age < 3 ? 34 : 30 + 52 * s} ry={age < 3 ? 8 : 9} fill={age < 3 ? "#8a5a35" : "rgba(20,30,20,.22)"} stroke={age < 3 ? INK : "none"} strokeWidth="3" />

      {age === 0 && <g><ellipse cx="180" cy="350" rx="10" ry="7" fill="#e0a868" stroke={INK} strokeWidth="3" transform="rotate(-18 180 350)" /></g>}
      {(age === 1 || age === 2) && (
        <g className={`tr-grow${isNew(age)}`}>
          <path d={`M180 354 q -3 -${age * 18} 1 -${age * 30}`} fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
          <path d={`M180 354 q -3 -${age * 18} 1 -${age * 30}`} fill="none" stroke={c.dark} strokeWidth="4.5" strokeLinecap="round" />
          {(age === 1 ? [[181, 325, 1]] : [[181, 295, 1], [179, 322, 0.8]]).map(([x, y, k], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${k})`} fill={c.leaf} stroke={INK} strokeWidth="3" strokeLinejoin="round">
              <path d="M0 0 C -8 -22 -32 -24 -40 -14 C -32 4 -12 8 0 0 Z" /><path d="M0 0 C 8 -24 32 -28 42 -18 C 34 2 12 8 0 0 Z" />
            </g>
          ))}
        </g>
      )}

      {age >= 3 && (
        <g transform={`translate(180 352) scale(${s})`}>
          <g className="tr-sway">
            <g stroke={INK} strokeLinecap="round" fill="none" strokeWidth="22">
              {age >= 4 && <path d="M-2 -92 Q -30 -112 -62 -152" />}{age >= 8 && <path d="M2 -104 Q 34 -122 64 -158" />}
            </g>
            <path d="M-34 4 C-16 -8 -15 -60 -13 -170 L13 -170 C15 -60 17 -8 36 4 C 18 0 8 2 0 8 C -8 2 -18 0 -34 4 Z" fill="#9a6337" stroke={INK} strokeWidth={4 / Math.max(s, 0.6)} strokeLinejoin="round" />
            <g stroke="#9a6337" strokeLinecap="round" fill="none" strokeWidth="14">
              {age >= 4 && <path d="M0 -92 Q -30 -112 -62 -152" />}{age >= 8 && <path d="M0 -104 Q 34 -122 64 -158" />}
            </g>
            <path d="M-4 -20 Q -7 -70 -4 -120 M6 -40 Q 8 -70 5 -100" stroke="#7a4a26" strokeWidth="3" fill="none" strokeLinecap="round" />
            <g className="tr-crown">
              {blobs.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + 4 / Math.max(s, 0.6)} fill={INK} />)}
              {blobs.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={c.dark} />)}
              {blobs.map(([x, y, r], i) => <circle key={i} cx={x - 2} cy={y - 6} r={r - 5} fill={c.leaf} />)}
              {blobs.map(([x, y, r], i) => <circle key={i} cx={x - r * 0.28} cy={y - r * 0.42} r={r * 0.36} fill={c.light} opacity=".75" />)}
              {age >= 11 && FLOWERS.filter(inCrown).slice(0, age >= 17 ? 12 : 5).map(([x, y], i) => (
                <g key={i} className={isNew(11) || isNew(17)} transform={`translate(${x} ${y})`}>
                  {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={6 * Math.cos((a * Math.PI) / 180)} cy={6 * Math.sin((a * Math.PI) / 180)} r="5" fill={c.flower} />)}
                  <circle r="3.6" fill="#ff9f2e" />
                </g>
              ))}
              {age >= 20 && age < 23 && FRUIT.filter(inCrown).map(([x, y], i) => <circle key={i} className={isNew(20)} cx={x} cy={y} r="8" fill="#b8e04a" stroke={INK} strokeWidth="3" />)}
              {age >= 23 && FRUIT.filter(inCrown).map(([x, y], i) => <text key={i} className={`tr-e${isNew(23)}`} x={x} y={y + 9} fontSize="26">{kind.fruit}</text>)}
            </g>
          </g>
        </g>
      )}

      {DECOR.slice(0, decor).map((d, i) => {
        /* on a grown tree each hangs in its own spot; around a sprout they sit
           on and beside the little stem, so an early present still shows */
        const [x, y, size] = age >= 3 ? [X(d.at[0]), Y(d.at[1]), 13 + 9 * s] : [...SPROUT_AT[i % SPROUT_AT.length], 20];
        return <text key={d.icon} className="tr-e tr-a-sway" x={x} y={y} fontSize={size}>{d.icon}</text>;
      })}
      {MORNINGS.map((m, i) => {
        const n = i + 1;
        if (!m.at || n > age || (m.until && age >= m.until)) return null;
        const [on, x, y, size = 26] = m.at;
        const px = on === "tree" ? X(x) : x, py = on === "tree" ? Y(y) : y;
        return <g key={n} className={isNew(n)}>
          <text className={`tr-e${m.anim ? ` tr-a-${m.anim}` : ""}`} x={px} y={py} fontSize={size} style={{ animationDelay: `${(n % 5) * 0.4}s` }}>{m.icon}</text>
        </g>;
      })}
      {age >= 29 && [[60, 300], [112, 262], [250, 286], [300, 322], [206, 330], [150, 312], [330, 262], [34, 256]].map(([x, y], i) => <circle key={i} className="tr-fly" cx={x} cy={y} r="3.4" fill="#fff59a" style={{ animationDelay: `${i * 0.45}s` }} />)}
      {age >= 30 && <text className={`tr-e tr-top${isNew(30)}`} x="180" y="66" fontSize="46">🌟</text>}
    </svg>
  );
}
