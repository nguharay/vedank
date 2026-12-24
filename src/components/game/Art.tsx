/* ---------- the app's own drawn icons ----------
   System emoji look different on every phone (and flat on most), so the
   chrome — tabs, dock, header stats — and the quick-game tiles use these
   instead: one sticker style, a dark outline, a flat fill and a white shine.
   No gradients with ids, so any number can sit on one page. */

const O = "#1d1b33"; /* the outline, the same ink as the cards' borders */
const s = { stroke: O, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export type UiIconName =
  | "learn" | "today" | "play" | "home" | "league" | "speed" | "magic" | "sticks" | "dojo" | "save" | "heart" | "lock" | "card";

export function UiIcon({ name, size = "1em" }: { name: UiIconName; size?: string }) {
  return (
    <svg className={`ui-ico ui-${name}`} viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      {UI[name]}
    </svg>
  );
}

const UI: Record<UiIconName, React.ReactNode> = {
  /* an open book with a spark: lessons */
  learn: (
    <>
      <path d="M16 9.5C12.5 7 8 6.5 3.5 7.5v17c4.5-1 9-.5 12.5 2 3.5-2.5 8-3 12.5-2v-17C24 6.5 19.5 7 16 9.5z" fill="#fff" {...s} />
      <path d="M16 9.5c-3.5-2.5-8-3-12.5-2v17c4.5-1 9-.5 12.5 2z" fill="#5b8def" {...s} />
      <path d="M16 9.5v17" {...s} />
      <path d="M19.5 12.5c2-.8 4-1 6-.8M19.5 16.5c2-.8 4-1 6-.8M19.5 20.5c2-.8 4-1 6-.8" stroke="#b8b2c9" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7 11c1.5-.5 3-.6 4.5-.3" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".75" />
      <path d="M25 1.5l1.2 2.6 2.6 1.2-2.6 1.2L25 9.1l-1.2-2.6-2.6-1.2 2.6-1.2z" fill="#ffc83a" stroke={O} strokeWidth="1.2" strokeLinejoin="round" />
    </>
  ),
  today: (
    <>
      <rect x="4" y="6" width="24" height="22" rx="5" fill="#fff" {...s} />
      <path d="M4 11a5 5 0 0 1 5-5h14a5 5 0 0 1 5 5v2H4z" fill="#ff5a6e" {...s} />
      <path d="M10 3.5v5M22 3.5v5" {...s} fill="none" />
      <path d="M13 17.5l2.5-1.5V25M13 25h5" {...s} fill="none" />
      <circle cx="23" cy="21" r="1.6" fill="#ffb02e" />
    </>
  ),
  play: (
    <>
      <path d="M9 9h14c4 0 6 3 6.5 7.5l.6 5.5c.4 3.5-3.6 5-5.6 2.4L22 21H10l-2.5 3.4C5.5 27 1.5 25.5 1.9 22l.6-5.5C3 12 5 9 9 9z" fill="#7a58c0" {...s} />
      <path d="M9 13.5v5M6.5 16h5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="21.5" cy="14.5" r="1.7" fill="#ffd34d" />
      <circle cx="24.5" cy="17.5" r="1.7" fill="#4fd1a5" />
      <path d="M8 11.5c2-1 4-1 6-1" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
    </>
  ),
  home: (
    <>
      <path d="M4 15L16 4.5 28 15" fill="none" {...s} strokeWidth="6" />
      <path d="M7 13v13h18V13L16 5.5z" fill="#ffcf5a" {...s} />
      <path d="M13 26v-7h6v7" fill="#ff7a59" {...s} />
      <path d="M4 15L16 4.5 28 15" fill="none" stroke="#ff5a6e" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  league: (
    <>
      <path d="M9 5h14v6a7 7 0 0 1-14 0z" fill="#ffc83a" {...s} />
      <path d="M9 7.5H5c0 4 2 6 5 6.5M23 7.5h4c0 4-2 6-5 6.5" fill="none" {...s} />
      <path d="M14 18h4l1 5h-6z" fill="#e0a21b" {...s} />
      <rect x="9.5" y="23" width="13" height="5" rx="1.5" fill="#7a58c0" {...s} />
      <path d="M12.5 8v3.5" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".75" />
    </>
  ),
  /* a lightning bolt: Speed Quiz */
  speed: (
    <>
      <path d="M18.5 2.5L6 18h8l-2.5 11.5L26 13h-8.5z" fill="#ffc83a" {...s} />
      <path d="M16 6.5l-5.5 7" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".8" />
    </>
  ),
  /* a top hat and a wand with a spark: Magic Tricks */
  magic: (
    <>
      <path d="M7 23h18v3.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 7 26.5z" fill="#3b3363" {...s} />
      <path d="M9.5 10h13l-1 13h-11z" fill="#3b3363" {...s} />
      <path d="M10 19.5h12" stroke="#ff5a6e" strokeWidth="3" />
      <path d="M4 26.5h24" {...s} />
      <path d="M21 9L27 3" stroke={O} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M26.5 1.2l.9 2 2 .9-2 .9-.9 2-.9-2-2-.9 2-.9z" fill="#ffc83a" stroke={O} strokeWidth="1" strokeLinejoin="round" />
      <path d="M12 12.5v4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".6" />
    </>
  ),
  /* three matchsticks: the Matchstick Puzzles */
  sticks: (
    <>
      <path d="M6 27L20 7" stroke={O} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M6 27L20 7" stroke="#f2c27b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M26 27L12 7" stroke={O} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M26 27L12 7" stroke="#f2c27b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 20h16" stroke={O} strokeWidth="4.6" strokeLinecap="round" />
      <path d="M8 20h16" stroke="#f2c27b" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="20.6" cy="6.1" rx="2.4" ry="2.9" transform="rotate(35 20.6 6.1)" fill="#ff5a3c" {...s} strokeWidth="1.6" />
      <ellipse cx="11.4" cy="6.1" rx="2.4" ry="2.9" transform="rotate(-35 11.4 6.1)" fill="#ff5a3c" {...s} strokeWidth="1.6" />
      <ellipse cx="25" cy="20" rx="2.9" ry="2.4" fill="#ff5a3c" {...s} strokeWidth="1.6" />
    </>
  ),
  /* a little dojo: a curved roof, a red headband over the door */
  dojo: (
    <>
      <path d="M2.5 12.5C7 12 11.5 9 16 4.5c4.5 4.5 9 7.5 13.5 8l-2 2.5h-23z" fill="#3b3363" {...s} />
      <path d="M8 6.5l1.5 2M24 6.5l-1.5 2" {...s} />
      <rect x="6" y="15" width="20" height="12.5" rx="1" fill="#ffe8c2" {...s} />
      <path d="M4 27.5h24" {...s} strokeWidth="2.6" />
      <rect x="12.5" y="19" width="7" height="8.5" fill="#a0522d" {...s} />
      <path d="M6 17.2h20" stroke="#ff4d5e" strokeWidth="2.6" />
      <path d="M20.5 17.2l3 3M20.5 17.2l1 3.8" stroke="#ff4d5e" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="12" r="1.8" fill="#ffc83a" stroke={O} strokeWidth="1.2" />
      <path d="M8.5 21.5h2M21.5 22.5h2" stroke="#d9b98a" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  save: (
    <>
      <path d="M9 25a6 6 0 0 1-.8-11.9A8 8 0 0 1 23.5 11 6 6 0 0 1 23 25z" fill="#fff" {...s} />
      <path d="M16 13.5v8M12.5 18l3.5 3.5 3.5-3.5" fill="none" stroke="#e0a21b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  heart: (
    <>
      <path d="M16 27S3.5 19.5 3.5 11.5A6.5 6.5 0 0 1 16 8.6a6.5 6.5 0 0 1 12.5 2.9C28.5 19.5 16 27 16 27z" fill="#ff4d6d" {...s} />
      <path d="M8 10.5a3 3 0 0 1 3-2.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".8" />
    </>
  ),
  /* a Great Minds card: a gold-trimmed card with its medallion */
  card: (
    <>
      <rect x="9" y="3" width="17" height="23" rx="3" fill="#c8b6ff" {...s} transform="rotate(12 17.5 14.5)" />
      <rect x="5" y="6" width="18" height="24" rx="3.5" fill="#fffdf6" {...s} />
      <rect x="7.5" y="8.5" width="13" height="19" rx="2" fill="none" stroke="#e0a21b" strokeWidth="1.4" />
      <circle cx="14" cy="16" r="4.6" fill="#ff7a59" {...s} strokeWidth="1.6" />
      <path d="M12.6 14.6a2 2 0 0 1 1.6-.9" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity=".8" />
      <path d="M10 24h8" stroke="#b8b2c9" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  lock: (
    <>
      <path d="M10 14v-3a6 6 0 0 1 12 0v3" fill="none" {...s} strokeWidth="2.6" />
      <rect x="6" y="14" width="20" height="14" rx="4" fill="#ffc83a" {...s} />
      <circle cx="16" cy="20" r="2" fill={O} />
      <path d="M16 21v3" {...s} />
    </>
  ),
};

/* ---------- ninja league badges ----------
   A round badge in the league's colour with its sign: a sprout (Rookie), a
   wind swirl (Wind), a lightning bolt (Thunder), a flame (Legend). Drawn, so
   they look the same on every phone. */
const BADGE_FILL = ["#4caf50", "#18a7c2", "#ffb020", "#ff4d4d"];
const BADGE_RING = ["#2e7d32", "#0e7490", "#b45309", "#b91c1c"];
export function LeagueBadge({ tier, size = "1.2em" }: { tier: number; size?: string }) {
  const t = Math.max(0, Math.min(3, tier));
  return (
    <svg className="league-badge" viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <circle cx="16" cy="16" r="13.5" fill={BADGE_FILL[t]} {...s} />
      <circle cx="16" cy="16" r="10.5" fill="none" stroke={BADGE_RING[t]} strokeWidth="1.4" opacity=".55" />
      {t === 0 && (
        <>
          <path d="M16 24v-8" {...s} strokeWidth="2.4" fill="none" />
          <path d="M16 16c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5z" fill="#c8f7a0" {...s} strokeWidth="1.6" />
          <path d="M16 18.5c0-3.2-2.4-5.2-5.6-5.2 0 3.2 2.4 5.2 5.6 5.2z" fill="#c8f7a0" {...s} strokeWidth="1.6" />
        </>
      )}
      {t === 1 && (
        <path d="M8.5 12.5h11a3 3 0 1 0-3-3M7.5 16.5h15.5a3.2 3.2 0 1 1-3.2 3.2M9.5 20.5h6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      )}
      {t === 2 && <path d="M17.8 6.5L10 17h5.2l-1.6 8.5L22 14.5h-5.4z" fill="#fff6c2" {...s} strokeWidth="1.6" />}
      {t === 3 && (
        <>
          <path d="M16 25.5c-4.4 0-7-2.8-7-6.4 0-4 3.2-5.6 3.6-9.6 2.4 1.4 3 3.4 3 5 1-1.8 1.4-4.6.6-7.5 4.4 2.4 7.8 6.6 7.8 12.1 0 3.6-3 6.4-8 6.4z" fill="#ffd34d" {...s} strokeWidth="1.6" />
          <path d="M16 25.5c-2 0-3.2-1.3-3.2-3 0-2 1.6-2.8 2-4.8 1.6 1 2 2.4 1.8 3.4.8-.6 1.4-1.6 1.6-2.6 1 1 1.6 2.4 1.6 3.8 0 1.8-1.4 3.2-3.8 3.2z" fill="#fff" />
        </>
      )}
      <path d="M8 10.5a9 9 0 0 1 4-4" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}


/* ---------- rendered art ----------
   Lit 3D pictures (public/games/cards, public/games/sprites), made in Blender
   by the scripts in scripts/art. */
export function CardArt({ id }: { id: string }) {
  return (
    <span className="card-art" aria-hidden="true">
      <img src={`/games/cards/${id}.webp`} alt="" width={720} height={540} loading="lazy" decoding="async" draggable={false} />
    </span>
  );
}
/* the rendered twin of an emoji (scripts/render3d/items.js); an emoji with no
   picture shows as itself */
const EMOJI_ART: Record<string, string> = {
  "👾": "m-oni", "🐙": "m-tako", "🦖": "m-rex", "🦊": "m-fox", "🤖": "m-robo", "🦂": "m-scorp", "🥷": "m-ninja", "🦇": "m-bat", "🐺": "m-wolf", "🦈": "m-shark",
  "🐢": "r-turtle", "🐌": "r-snail", "🐰": "r-rabbit", "🐆": "r-cheetah",
  "🍙": "k-onigiri", "🍵": "k-tea", "🥪": "k-sando", "🍗": "k-karaage", "🍦": "k-ice", "🍱": "k-bento", "🥟": "k-nikuman", "☕": "k-coffee", "🍮": "k-pudding", "🍞": "k-bread",
};
/* the racers, each in their own go-kart as on the cover; anyone without a
   picture (friends online) rides the plain kart */
const KART_ART: Record<string, string> = { "🐢": "rk-turtle", "🐌": "rk-snail", "🐰": "rk-rabbit", "🦊": "rk-fox", "🐆": "rk-cheetah" };
export function Kart({ e }: { e: string }) {
  const id = KART_ART[e];
  return <span className="race-kart"><Sprite id={id ?? "rk-empty"} />{!id && <em>{e}</em>}</span>;
}
export function EmojiArt({ e }: { e: string }) {
  const id = EMOJI_ART[e];
  return id ? <Sprite id={id} className="emoji-art" /> : <>{e}</>;
}
export function Sprite({ id, className = "" }: { id: string; className?: string }) {
  return <img className={`sprite ${className}`} src={`/games/sprites/${id}.webp`} alt="" draggable={false} />;
}
