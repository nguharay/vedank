/* 🔗 where a notification can land. A reminder's link is "/?go=<id>"; the
   game reads it (GameApp, goTo) and the reminders admin lists it by name.
   Plain data, safe in the browser and on the server. */
export type Destination = { id: string; group: "Main pages" | "Practice" | "Play with friends" | "Games"; label: string };

export const DESTINATIONS: Destination[] = [
  { id: "daily", group: "Main pages", label: "🔥 Daily Challenge" },
  { id: "lesson", group: "Main pages", label: "📘 The player's next lesson" },
  { id: "home", group: "Main pages", label: "🏠 Home (learning map)" },
  { id: "games", group: "Main pages", label: "🎮 Play (all games)" },
  { id: "tree", group: "Main pages", label: "🌳 My tree" },
  { id: "rank", group: "Main pages", label: "🏆 Rank and leagues" },
  { id: "cards", group: "Main pages", label: "🎴 Card collection" },

  { id: "train", group: "Practice", label: "🥋 Dojo (all practice)" },
  { id: "blitz", group: "Practice", label: "⚡ Speed Quiz" },
  { id: "tricks", group: "Practice", label: "🔮 Magic Tricks" },
  { id: "matchsticks", group: "Practice", label: "🔥 Matchstick Puzzles" },
  { id: "review", group: "Practice", label: "🩹 Fix Your Misses" },

  { id: "friends", group: "Play with friends", label: "👥 Friends and duels" },
  { id: "invite", group: "Play with friends", label: "💌 Invite a friend" },
  { id: "party", group: "Play with friends", label: "🎉 Multiplayer games (list)" },
  { id: "target", group: "Play with friends", label: "🏹 Target Hunt" },
  { id: "vault", group: "Play with friends", label: "🔐 Vault Crackers" },
  { id: "turf", group: "Play with friends", label: "🎨 Turf War" },
  { id: "tower", group: "Play with friends", label: "🗼 Sutra Tower" },
  { id: "tug", group: "Play with friends", label: "🪢 Tug of War" },
  { id: "buzz", group: "Play with friends", label: "🔔 Buzzer Quiz" },
  { id: "bingo", group: "Play with friends", label: "🎱 Math Bingo" },

  { id: "crossmath", group: "Games", label: "➕ Cross Math" },
  { id: "slide", group: "Games", label: "🧱 Slide Blocks" },
  { id: "race", group: "Games", label: "🏁 Math Race" },
  { id: "sushi", group: "Games", label: "🍣 Sushi Shop" },
  { id: "castle", group: "Games", label: "🏯 Castle Defense" },
  { id: "konbini", group: "Games", label: "🏪 Konbini Cashier" },
  { id: "crossword", group: "Games", label: "🧩 Number Crossword" },
  { id: "rhythm", group: "Games", label: "🎵 Rhythm Tap" },
  { id: "ninja", group: "Games", label: "🥷 Ninja Slice" },
  { id: "space", group: "Games", label: "🚀 Space Blaster" },
  { id: "river", group: "Games", label: "🐸 River Hop" },
  { id: "runner", group: "Games", label: "🏃 Math Runner" },
  { id: "digitsum", group: "Games", label: "9️⃣ Digit Sum" },
  { id: "match", group: "Games", label: "🃏 Number Match" },
  { id: "memory", group: "Games", label: "🎴 Memory Pairs" },
  { id: "pop", group: "Games", label: "🎈 Number Pop" },
  { id: "ttt", group: "Games", label: "⭕ Math Tic-Tac-Toe" },
];
export const DEST_GROUPS = ["Main pages", "Practice", "Play with friends", "Games"] as const;

export const goUrl = (id: string) => `/?go=${id}`;
/* the page a link asks for, or null (not a page link, or an unknown one) */
export function goId(url: string): string | null {
  const m = /^\/\?go=([a-z]+)$/.exec(url);
  return m && DESTINATIONS.some((d) => d.id === m[1]) ? m[1] : null;
}
/* a path on this site only: "//other.site" and "/\other.site" leave it */
export const isOwnPath = (url: string) => /^\/(?![/\\])/.test(url);
