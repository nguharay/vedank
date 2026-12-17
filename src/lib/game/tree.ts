/* ---------- 🌳 My tree ----------
   Learning waters the tree, and it grows by one step overnight: there is
   something new on it every morning after a day with at least one drop. A
   full can (3 drops) also brings a present. The new thing is only shown when
   the player looks, so `grown` can be ahead of `shown`. Missed days never
   take anything away; the tree just droops until the next drop.
   Pure functions on a small state object, kept on the device and, for a
   signed-in player, on the account (treeStore.ts). */

export const TREE_DROPS = 3;
export const TREE_STEPS = 30;          /* mornings until a tree is finished */
const DROOP_DAYS = 2;

export type TreeState = {
  grown: number;       /* mornings earned so far, all trees together */
  shown: number;       /* mornings the player has looked at */
  day: string;         /* the day `drops` belongs to */
  drops: number;
  last: string;        /* the last day with any water */
  gifts: number;       /* presents waiting to be opened */
  decor: number;       /* presents opened: that many decorations hang on it */
};
export const NEW_TREE: TreeState = { grown: 0, shown: 0, day: "", drops: 0, last: "", gifts: 0, decor: 0 };

/* the tree's day turns at 4:00 in the morning, where the player is */
export function treeDay(now = Date.now()): string {
  const d = new Date(now - 4 * 3600_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

/* turn a finished day's water into growth; safe to call any number of times */
export function settleTree(s: TreeState, today: string): TreeState {
  if (!s.drops || s.day >= today) return s;
  return { ...s, grown: s.grown + 1, gifts: s.gifts + (s.drops >= TREE_DROPS ? 1 : 0), drops: 0, day: today };
}
export function waterTree(s0: TreeState, today: string): TreeState {
  const s = settleTree(s0, today);
  return { ...s, day: today, last: today, drops: Math.min(TREE_DROPS, (s.day === today ? s.drops : 0) + 1) };
}
export const treeDroops = (s: TreeState, today: string) => !!s.last && daysBetween(s.last, today) >= DROOP_DAYS;
export const revealTree = (s: TreeState): TreeState => (s.shown < s.grown ? { ...s, shown: s.shown + 1 } : s);
export const openTreeGift = (s: TreeState): TreeState => (s.gifts > 0 ? { ...s, gifts: s.gifts - 1, decor: s.decor + 1 } : s);

/* which tree this is (0, 1, 2…) and how many mornings old. A finished tree
   stays up for the whole day it is finished; the next morning starts a new one. */
export function treeAge(shown: number): { no: number; age: number } {
  if (shown <= 0) return { no: 0, age: 0 };
  return { no: Math.floor((shown - 1) / TREE_STEPS), age: ((shown - 1) % TREE_STEPS) + 1 };
}

/* two copies of one player's tree (two devices): every counter only ever goes
   up, so the further one wins each; today's water goes with the later day */
export function mergeTree(a: TreeState, b: TreeState): TreeState {
  const late = a.day === b.day ? { day: a.day, drops: Math.max(a.drops, b.drops) } : a.day > b.day ? a : b;
  const decor = Math.max(a.decor, b.decor);
  return {
    grown: Math.max(a.grown, b.grown), shown: Math.max(a.shown, b.shown),
    day: late.day, drops: late.drops, last: a.last > b.last ? a.last : b.last,
    gifts: Math.max(a.gifts + a.decor, b.gifts + b.decor) - decor, decor,
  };
}
export const sameTree = (a: TreeState, b: TreeState) => JSON.stringify(a) === JSON.stringify(b);

export function readTree(raw: string | null): TreeState {
  try {
    const v = JSON.parse(raw || "null") as Partial<TreeState> | null;
    if (!v || typeof v !== "object") return NEW_TREE;
    const n = (x: unknown) => (Number.isFinite(x) ? Math.min(99_999, Math.max(0, Math.floor(Number(x)))) : 0);
    const str = (x: unknown) => (typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) ? x : "");
    const grown = n(v.grown);
    return { grown, shown: Math.min(grown, n(v.shown)), day: str(v.day), drops: Math.min(TREE_DROPS, n(v.drops)), last: str(v.last), gifts: n(v.gifts), decor: n(v.decor) };
  } catch { return NEW_TREE; }
}

/* ---------- the thirty mornings ----------
   icon: for the collection. at: where it sits: "tree" moves with the crown
   (tree units, see TreeArt), "land" is a fixed spot in the scene. No `at`:
   the drawing itself changes. hint: what is whispered the evening before. */
type L = [en: string, ja: string];
export type Morning = { icon: string; text: L; hint: L; at?: ["tree" | "land", number, number, number?]; until?: number; anim?: "fly" | "sway" | "wobble" | "hop" };
export const MORNINGS: Morning[] = [
  { icon: "🌱", text: ["A little sprout popped up!", "小さな芽が出たよ！"], hint: ["The soil is moving a little...", "土がちょっとうごいている…"] },
  { icon: "🍃", text: ["It has more leaves now.", "葉っぱがふえたよ。"], hint: ["The sprout is stretching...", "芽がせのびをしている…"] },
  { icon: "🐌", text: ["A snail came to say hello.", "カタツムリがあいさつに来たよ。"], hint: ["Someone slow is on the way...", "だれかが、ゆっくり近づいている…"], at: ["land", 88, 372], anim: "hop" },
  { icon: "🌿", text: ["Its first branch!", "はじめての枝がのびたよ！"], hint: ["The trunk feels ticklish...", "みきがむずむずしている…"] },
  { icon: "🍄", text: ["A mushroom grew overnight.", "一晩でキノコがはえたよ。"], hint: ["Something round is under the grass...", "草の下に、まるいものが…"], at: ["land", 262, 368] },
  { icon: "🦋", text: ["A butterfly found your tree.", "チョウがきみの木を見つけたよ。"], hint: ["Something is fluttering far away...", "遠くで、なにかがひらひら…"], at: ["land", 74, 236], anim: "fly" },
  { icon: "☘️", text: ["The leaves are getting thick.", "葉っぱがしげってきたよ。"], hint: ["So many little buds...", "小さなつぼみが、いっぱい…"] },
  { icon: "🪵", text: ["A second branch. Now it looks like a tree!", "2本めの枝。もう、りっぱな木だね！"], hint: ["Creak... the trunk is growing...", "ミシミシ…みきが太くなっている…"] },
  { icon: "🐞", text: ["A ladybird landed on a leaf.", "テントウムシが葉っぱにとまったよ。"], hint: ["Red with black dots. Who is it?", "赤くて、黒いてんてん。だれかな？"], at: ["tree", -62, -196, 20] },
  { icon: "🐦", text: ["A little bird moved in!", "小鳥が引っこしてきたよ！"], hint: ["You can hear singing...", "歌声がきこえる…"], at: ["tree", 66, -212], anim: "hop" },
  { icon: "🌸", text: ["The first flowers opened.", "はじめての花がさいたよ。"], hint: ["It smells sweet...", "あまいにおいがする…"] },
  { icon: "🐿️", text: ["A squirrel is looking for nuts.", "リスが木の実をさがしているよ。"], hint: ["A fluffy tail behind the tree...", "木のうしろに、ふわふわのしっぽ…"], at: ["land", 236, 360], anim: "hop" },
  { icon: "🐝", text: ["A bee came for the flowers.", "花のみつをもらいに、ハチが来たよ。"], hint: ["Bzzz...", "ブーン…"], at: ["land", 296, 214], anim: "fly" },
  { icon: "🪺", text: ["A nest! And there are eggs in it...", "鳥の巣だ！ たまごが入っているよ…"], hint: ["The little bird is carrying twigs...", "小鳥が小枝をはこんでいる…"], at: ["tree", 40, -158, 28], until: 15 },
  { icon: "🥚", text: ["The egg moved!", "たまごが、うごいたよ！"], hint: ["Tap, tap... from inside the nest...", "コツ、コツ…巣の中から音がする…"], at: ["tree", 40, -158, 26], until: 16, anim: "wobble" },
  { icon: "🐣", text: ["It hatched! Welcome, little one.", "うまれた！ ようこそ、ひなちゃん。"], hint: ["There is a crack in the egg...", "たまごに、ひびが入っている…"], at: ["tree", 40, -158, 28], anim: "hop" },
  { icon: "🌺", text: ["Flowers everywhere!", "木いっぱいに花がさいたよ！"], hint: ["The buds cannot wait...", "つぼみが、もうまちきれない…"] },
  { icon: "🦉", text: ["A wise owl sits here at night.", "ものしりフクロウがやってきたよ。"], hint: ["Hoo... hoo...", "ホー…ホー…"], at: ["tree", -30, -232, 28] },
  { icon: "🏮", text: ["Someone hung up a lantern.", "だれかが、ちょうちんをかざってくれたよ。"], hint: ["A warm light in the dark...", "くらやみに、あたたかい光…"], at: ["tree", -88, -118, 28], anim: "sway" },
  { icon: "🟢", text: ["Tiny green fruit!", "小さな青い実がなったよ！"], hint: ["The flowers are changing...", "花が、なにかにかわっていく…"] },
  { icon: "🐒", text: ["A cheeky monkey is hanging around.", "いたずらおサルがあそびに来たよ。"], hint: ["Who is giggling up there?", "木の上で、わらっているのはだれ？"], at: ["tree", 92, -150, 30], anim: "sway" },
  { icon: "🐢", text: ["A turtle came a long way to rest here.", "カメが、遠くから休みに来たよ。"], hint: ["It has been walking for days...", "何日も歩いてきた、だれかが…"], at: ["land", 52, 394] },
  { icon: "🥭", text: ["The fruit is ripe!", "実が、おいしそうにじゅくしたよ！"], hint: ["The green is turning gold...", "青い実が、金色に…"] },
  { icon: "🦜", text: ["A parrot who knows its times tables!", "九九が言えるオウムが来たよ！"], hint: ["“Seven eights are fifty-six!”", "「しちは ごじゅうろく！」"], at: ["tree", -96, -186, 28], anim: "hop" },
  { icon: "🏡", text: ["A tree house! Who lives there?", "ツリーハウスができた！ だれのおうちかな？"], hint: ["Knock, knock. Someone is building...", "トントン。だれかが、なにかを作っている…"], at: ["tree", 0, -176, 44] },
  { icon: "🐘", text: ["A baby elephant came to play.", "子ゾウがあそびに来たよ。"], hint: ["The ground is shaking a little...", "地面がちょっと、ゆれている…"], at: ["land", 306, 378, 46] },
  { icon: "🌈", text: ["A rainbow over your tree.", "きみの木に、にじがかかったよ。"], hint: ["Rain, then sun...", "雨のあとに、お日さま…"] },
  { icon: "🦚", text: ["A peacock is showing off.", "クジャクが羽をひろげているよ。"], hint: ["A very fancy guest is coming...", "とってもおしゃれなお客さんが…"], at: ["land", 130, 392, 36] },
  { icon: "✨", text: ["Fireflies all around!", "ホタルがいっぱい！"], hint: ["Little lights in the grass...", "草のかげに、小さな光…"] },
  { icon: "🌟", text: ["A star came down to the top. Your tree is complete!", "てっぺんに星がおりてきた！ きみの木のかんせいだ！"], hint: ["One star is brighter than the others...", "ひとつだけ、とても明るい星が…"] },
];

/* what the presents hold, in order; hung around the crown */
export const DECOR: { icon: string; name: L; at: [number, number] }[] = [
  { icon: "🎀", name: ["a ribbon", "リボン"], at: [-18, -104] },
  { icon: "🔔", name: ["a bell", "すず"], at: [60, -116] },
  { icon: "🎈", name: ["a balloon", "ふうせん"], at: [-118, -206] },
  { icon: "🎐", name: ["a wind chime", "ふうりん"], at: [-58, -128] },
  { icon: "⭐", name: ["a little star", "小さな星"], at: [-6, -262] },
  { icon: "🪁", name: ["a kite", "たこ"], at: [112, -228] },
  { icon: "🍭", name: ["a giant sweet", "大きなキャンディ"], at: [30, -258] },
  { icon: "🧸", name: ["a teddy bear", "くまのぬいぐるみ"], at: [-44, -170] },
  { icon: "🎵", name: ["a song", "歌"], at: [104, -190] },
  { icon: "💎", name: ["a jewel", "宝石"], at: [8, -216] },
];
export const TREE_NAMES: L[] = [["Mango tree", "マンゴーの木"], ["Cherry tree", "さくらの木"], ["Golden ginkgo", "金色のイチョウ"]];
