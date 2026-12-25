/* 🎄 the Christmas pictures, all drawn here (no images to download): the
   village at night inside the Home banner, and the ornaments that hang from
   the string of lights. Shown only in the season (lib/season.ts); decoration
   only, so hidden from screen readers and never in the way of a tap. */

function Pine({ x, y, s, lit = false }: { x: number; y: number; s: number; lit?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-2" y="-3" width="4" height="6" fill="#4a2f22" />
      <path d="M0 -40 L9 -25 H5 L13 -13 H8 L17 -1 H-17 L-8 -13 H-13 L-5 -25 H-9 Z" fill={lit ? "#1f7a4a" : "#17513f"} />
      <path d="M0 -40 L6 -30 L2 -32 L-1 -29 L-6 -30 Z M-13 -13 L-7 -16 L-2 -12 L4 -16 L13 -13 L5 -11 L-1 -8 L-6 -11 Z" fill="#f4faff" />
      {lit && <>
        <path d="M0 -48 L1.8 -43 L7 -43 L3 -40 L4.4 -35 L0 -38 L-4.4 -35 L-3 -40 L-7 -43 L-1.8 -43 Z" fill="#ffd84a" />
        <g className="xs-bulbs"><circle cx="-4" cy="-24" r="1.7" fill="#ff5a5a" /><circle cx="6" cy="-19" r="1.7" fill="#ffd84a" /><circle cx="-8" cy="-6" r="1.7" fill="#5ab8ff" /><circle cx="1" cy="-5" r="1.7" fill="#ff5a5a" /></g>
        <g className="xs-bulbs b"><circle cx="3" cy="-28" r="1.7" fill="#5ab8ff" /><circle cx="-2" cy="-17" r="1.7" fill="#ff9ad0" /><circle cx="10" cy="-5" r="1.7" fill="#ffd84a" /></g>
      </>}
    </g>
  );
}

function House({ x, y, s, wall }: { x: number; y: number; s: number; wall: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="9" y="-37" width="6" height="12" fill="#6b3a2e" /><rect x="8" y="-39" width="8" height="3" rx="1.5" fill="#f4faff" />
      <circle className="xs-smoke" cx="12" cy="-43" r="3" fill="#fff" /><circle className="xs-smoke b" cx="12" cy="-43" r="3" fill="#fff" />
      <rect x="-17" y="-19" width="34" height="20" fill={wall} />
      <path d="M-22 -17 L0 -37 L22 -17 Z" fill="#7c2c33" />
      <path d="M-24 -16 L0 -39 L24 -16 Q20 -12 17 -16 Q13 -12 10 -17 L0 -29 L-10 -17 Q-13 -12 -17 -16 Q-20 -12 -24 -16 Z" fill="#f4faff" />
      <g className="xs-window"><rect x="-13" y="-13" width="9" height="8" rx="1" fill="#ffd76a" /><rect x="5" y="-13" width="9" height="8" rx="1" fill="#ffd76a" /></g>
      <path d="M-8.5 -13 V-5 M-13 -9 H-4 M9.5 -13 V-5 M5 -9 H14" stroke={wall} strokeWidth="1" />
      <rect x="-3" y="-10" width="6" height="11" rx="2" fill="#54262a" /><circle cx="0" cy="-7" r="2" fill="none" stroke="#3fae6a" strokeWidth="1.4" />
    </g>
  );
}

export function XmasVillage() {
  return (
    <span className="xs" aria-hidden="true">
      <span className="xs-moon" />
      <span className="xs-santa"><i>🦌</i><i>🦌</i><i className="sl">🛷</i><i className="st">🎅</i></span>
      <svg viewBox="0 0 360 96" preserveAspectRatio="xMidYMax slice">
        <path d="M0 52 Q50 26 104 46 T212 40 T300 38 T360 48 V96 H0 Z" fill="#5d78b5" />
        <Pine x={24} y={56} s={0.6} /><Pine x={132} y={52} s={0.55} /><Pine x={228} y={50} s={0.6} /><Pine x={336} y={50} s={0.65} />
        <path d="M0 68 Q70 48 150 64 T290 60 T360 64 V96 H0 Z" fill="#a9c3ea" />
        <House x={76} y={70} s={0.95} wall="#b8683f" /><House x={252} y={69} s={1} wall="#a4553c" /><House x={306} y={73} s={0.75} wall="#c98a4b" />
        <Pine x={112} y={74} s={0.75} /><Pine x={36} y={78} s={0.95} />
        <path d="M0 80 Q90 66 180 80 T360 76 V96 H0 Z" fill="#f4faff" />
        <Pine x={176} y={86} s={1.15} lit /><Pine x={340} y={84} s={0.85} />
        {/* a snowman by the tree */}
        <g transform="translate(212 86)"><circle cy="-5" r="7" fill="#fff" stroke="#c9dcf2" /><circle cy="-16" r="5" fill="#fff" stroke="#c9dcf2" /><path d="M-5 -12.5 Q0 -9.5 5 -12.5 L6 -8" stroke="#e0353a" strokeWidth="2.4" fill="none" /><path d="M-5 -20 H5 M-3 -21 V-26 H3 V-21 Z" stroke="#2a2340" strokeWidth="1.8" fill="#2a2340" /><circle cx="-1.8" cy="-17" r=".8" /><circle cx="1.8" cy="-17" r=".8" /><path d="M0 -15.8 L5 -15 L0 -14.5 Z" fill="#ff8a1c" /></g>
      </svg>
      <span className="xs-snow" /><span className="xs-snow b" />
    </span>
  );
}

/* baubles, stars and bells on threads, swinging a little */
const HANG: [string, number, number][] = [["ball r", 5, 9], ["star", 21, 15], ["ball g", 37, 7], ["bell", 62, 8], ["ball y", 78, 14], ["ball b", 93, 8]];
export function XmasOrnaments() {
  return (
    <div className="xmas-hang" aria-hidden="true">
      {HANG.map(([k, x, l], i) => (
        <span key={i} style={{ left: `${x}%`, "--l": `${l}px`, animationDelay: `-${i * 0.7}s` } as React.CSSProperties}>
          <i className={k}>{k === "star" ? "⭐" : k === "bell" ? "🔔" : ""}</i>
        </span>
      ))}
    </div>
  );
}
