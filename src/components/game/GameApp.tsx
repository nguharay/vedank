"use client";
import { FestiveBanner } from "./FestiveBanner";
import { XmasOrnaments } from "./XmasScene";
import { isMusicSeason, isXmasSeason } from "@/lib/season";
import { armXmasMusic, disarmXmasMusic, setXmasQuiet } from "./xmasMusic";
import { initNativeApp, setNativeAtHome } from "@/lib/native";
import { goId } from "@/lib/game/destinations";
import { PARTY_GAMES, type PartyGame } from "@/lib/game/party";
import { HomeBanner } from "./HomeBanner";
import { useRoomPoll } from "./useRoomPoll";

import { Fragment, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { flushSync } from "react-dom";
import { boardFitStyle, transition } from "./util";
import { UiIcon, CardArt, LeagueBadge } from "./Art";
import { PartyGames } from "./views/PartyGames";
import { StreakIcon } from "./StreakIcon";
import { signOut } from "next-auth/react";
import {
  TOPICS,
  TOPIC_BY_ID,
  STAGE_COUNT,
  STAGE_DIFF,
  BLITZ_TOPICS,
  BLITZ_LEVELS,
  blitzDiff,
  blitzLevel,
  blitzHardOn,
  BLITZ_HARD_MIN_TIER,
  harderDiff,
  closeDistractors,
  QUESTIONS_PER_STAGE,
  makeDistractors,
  RANKS_JA,
  GUEST_TOPICS,
  type Difficulty,
  type Problem,
  type Topic,
  type Lang,
} from "@/lib/game/topics";
import {
  PUZZLES,
  TRAY_SIZE,
  slotsFor,
  cloneGlyphs,
  currentEquationText,
  evalEquation,
  type Glyph,
} from "@/lib/game/matchstick";
import {
  topicProgressOf,
  stageUnlocked,
  totalGems,
  levelInfo,
  stageOutcome,
  type ProgressState,
} from "@/lib/game/state";
import { deleteMyAccountAction, finishStageAction, solvePuzzleAction, leaderboardAction, dailyStatusAction, dailyWinnersAction, startDailyAction, answerDailyAction } from "@/lib/actions/game-actions";
import {
  shopStateAction, buyItemAction,
  importGuestProgressAction,
  consumeItemAction, recordMistakeAction, reviewListAction, fixMistakeAction,
} from "@/lib/actions/game-actions";
import { SHOP_ITEMS } from "@/lib/game/quests";
import {
  friendCodeAction, addFriendAction, removeFriendAction, friendsAction,
  challengeAction, answerChallengeAction,
} from "@/lib/actions/game-actions";
import type { Friend, ChallengeRow } from "@/lib/game/friends";
import { myClassesAction, joinClassAction, leaveClassAction } from "@/lib/actions/game-actions";
import type { Membership } from "@/lib/game/classroom";
import {
  competitionsAction, startCompetitionAction, submitCompetitionAction, competitionBoardAction,
  createFriendCompetitionAction, endCompetitionAction, saveTopicOverrideAction,
  pushStatusAction, savePushSubscriptionAction, removePushSubscriptionAction,
  saveGuestPushAction, touchGuestPushAction, removeGuestPushAction, savePreferredLangAction,
  tttCreateAction, tttJoinAction, tttRoomAction, tttMoveAction, tttRematchAction, tttChallengeFriendAction,
} from "@/lib/actions/game-actions";
import type { CompetitionSummary, CompQuestion, CompRow } from "@/lib/game/competition";
import { COMP_LEVELS } from "@/lib/game/competition";
import type { InventoryState, ReviewStats } from "@/lib/game/engagement";
import type { LeaderboardData } from "@/lib/game/progress";
import { ACHIEVEMENTS } from "@/lib/game/achievements";
import { Mascot } from "./Mascot";
import { TRICK_BY_ID } from "@/lib/game/tricks";
import { dailyQuestions, todayKey, myTimeZone, seededRandom, withSeededRandom, type DailyQuestion } from "@/lib/game/daily";
import { applyOverride, type OverrideMap, type TopicOverride } from "@/lib/game/overrides";
import { newGame as tttNewGame, play as tttPlay, pass as tttPass, cpuMove as tttCpu, turnSeconds as tttTurnSeconds, normaliseRoomCode, type TTTState, type TTTLevel, type Mark } from "@/lib/game/ttt";
import type { RoomView } from "@/lib/game/tttOnline";
import { InterestForm, ClassesHero } from "@/components/InterestForm";
import { monsterFor } from "./monsters";
import { buildPopRound, popUpMs, popPoints, type PopRound } from "@/lib/game/minigames";
import { buildMatchRound, isPair, matchScore,
  dailySeed, dailyGameId, dailyGameKey, QUICK_GAMES, quickGame,
  type QuickRound,
  type MatchTile } from "@/lib/game/minigames";
import type { DailyStatus, DailyWinners } from "@/lib/game/league";
import { LeagueCrown } from "./LeagueCrown";
import { useTree } from "./useTree";
import { TREE_DROPS, type TreeState } from "@/lib/game/tree";
import { useConfetti } from "./useConfetti";
import { useSound } from "./useSound";
import dynamic from "next/dynamic";
/* The action games are loaded only when one is opened, so the home screen
   does not download them up front. */
const MyTree = dynamic(() => import("./MyTree").then((m) => m.MyTree), { ssr: false });
const RunnerGame = dynamic(() => import("./views/RunGames").then((m) => m.RunnerGame), { ssr: false });
const RaceGame = dynamic(() => import("./views/RunGames").then((m) => m.RaceGame), { ssr: false });
const SushiShop = dynamic(() => import("./views/ShopGames").then((m) => m.SushiShop), { ssr: false });
const CastleDefense = dynamic(() => import("./views/ShopGames").then((m) => m.CastleDefense), { ssr: false });
const KonbiniCashier = dynamic(() => import("./views/TownGames").then((m) => m.KonbiniCashier), { ssr: false });
const NumberCrossword = dynamic(() => import("./views/TownGames").then((m) => m.NumberCrossword), { ssr: false });
const CrossMath = dynamic(() => import("./views/TownGames").then((m) => m.CrossMath), { ssr: false });
const RhythmTap = dynamic(() => import("./views/RhythmTap").then((m) => m.RhythmTap), { ssr: false });
const NinjaSlice = dynamic(() => import("./views/NinjaSlice").then((m) => m.NinjaSlice), { ssr: false });
const SpaceBlaster = dynamic(() => import("./views/SpaceBlaster").then((m) => m.SpaceBlaster), { ssr: false });
const SlideBlocks = dynamic(() => import("./views/SlideBlocks").then((m) => m.SlideBlocks), { ssr: false });
const RiverHop = dynamic(() => import("./views/RiverHop").then((m) => m.RiverHop), { ssr: false });
import type { HomeGameId } from "./homeGames";
import { StoryIntro } from "./StoryIntro";
import { GameDemo, demoDue, markDemoSeen } from "./GameDemo";
import { InviteSheet } from "./InviteSheet";
import { RewardsLayer } from "./Rewards";
import { Tour, TOUR_KEY } from "./Tour";
import { isUnlocked, gamesToUnlock, seedPlayed, CARDS, ownedCards, awardLevelCards } from "@/lib/game/progression";
import { ArcadeMarks } from "./views/RunResults";
import { SPEEDS, SpeedPick, bestKeyAt, readSpeed, type Speed } from "./views/SpeedPick";
import { track, trackAppOpen, setAudience, trackScreen } from "@/lib/analytics";
import { useTheme } from "./useTheme";
import { useSkins, SKINS, skinName, skinBlurb, skinUnlockLabel } from "./useSkins";
import { Buddy } from "./Buddy";
import { NinjaKid } from "./NinjaKid";
import { useBuddy, line } from "./useBuddy";
import { quoteOfTheDay, quoteText, quoteBy, type Quote } from "@/lib/game/quotes";
import { ShareSheet, type ShareFocus } from "./ShareCard";
import { useLang, UI } from "./i18n";
import { rankLeague, leagueCutoff, topicBadge, topicBadges } from "@/lib/game/rankLeague";
import { ri, shuffle, weightedPick, urlBase64ToUint8Array, RollUp, fmt, sameLoc, haptic, rankLabel, SPRINT_LEN, BLITZ_DEFAULT_LEVEL, BLITZ_BOOST_MS } from "./util";
import type { View, Mode, Loc } from "./util";
import { HomeView, PracticeView, ArenaView, TopicView, StageMapView, DailyView, TricksView, BlitzView } from "./views";
import { SITE_URL } from "@/lib/site";

/* A reward that snaps into place reads as a label. One that climbs reads as
   something you earned — the whole difference is ~600ms. */

/* Blitz pacing now comes from the chosen level (see BLITZ_LEVELS in topics.ts)
   rather than one fixed ramp. */

/* "tomorrow" / "in 3 days" — a date stamp would mean nothing to a child, and
   the exact hour is noise when reviews land at the start of a day. */

/* The notification asks. One is picked each time the sheet opens (never the
   same one twice running), so it reads like the buddy talking, not a system
   dialog. None of them mention how often or when, by request. */
const NOTIFY_ASKS = [
  { titleJa: "ちょっとおねがい", bodyJa: "「ときどき声をかけてもいい？」\nストリークが消えそうなときや、新しいチャレンジが始まるときに知らせるね。",
    titleEn: "One small request", bodyEn: "\u201cCan I give you a shout now and then?\u201d\nI\u2019ll tell you when your streak is about to end and when a new challenge starts.",
    yesJa: "いいよ、おしえて！", yesEn: "Yes, remind me!" },
  { titleJa: "キングピコが動きだした ⚔️", bodyJa: "「モンスターが来たら、すぐ知らせるね！」\nお城を守るチャンスをのがさないで。",
    titleEn: "King Blip is on the move ⚔️", bodyEn: "\u201cI\u2019ll shout the moment monsters show up!\u201d\nNever miss a chance to defend your castle.",
    yesJa: "知らせて！", yesEn: "Warn me!" },
  { titleJa: "ストリーク、守りたい？🔥", bodyJa: "「ストリークが消える前に、知らせてあげる！」",
    titleEn: "Want to keep your streak? 🔥", bodyEn: "\u201cI\u2019ll nudge you before your streak runs out!\u201d",
    yesJa: "守る！", yesEn: "Protect it!" },
];
/* Guests get their own asks: progress that lives only on this phone. */
const GUEST_ASKS: typeof NOTIFY_ASKS = [
  { titleJa: "ちょっとだけ、おねがい 🙏", bodyJa: "「きみの記録、なくしたくないな」\nお知らせで、続けるのを手伝うよ。",
    titleEn: "One tiny favour 🙏", bodyEn: "\u201cI don\u2019t want your progress to fade.\u201d\nA little reminder keeps it going.",
    yesJa: "手伝って！", yesEn: "Help me keep going!" },
  { titleJa: "また遊びにきてね 👋", bodyJa: "「ゲストでも、待ってるよ」\nそっと声をかけてもいい？",
    titleEn: "Come back and play 👋", bodyEn: "\u201cGuest or not, I\u2019ll be waiting.\u201d\nMay I call you softly?",
    yesJa: "よんでいいよ", yesEn: "You can call me" },
];
const asksFor = (guest: boolean) => (guest ? GUEST_ASKS : NOTIFY_ASKS);
/* a different ask from the last one shown */
function pickAskLine(guest: boolean): number {
  const list = asksFor(guest);
  let last = -1;
  try { last = Number(localStorage.getItem("sutraSprint.askLine") ?? -1); } catch {}
  let n = Math.floor(Math.random() * list.length);
  if (n === last) n = (n + 1) % list.length;
  try { localStorage.setItem("sutraSprint.askLine", String(n)); } catch {}
  return n;
}

const MY_LEAGUE_KEY = "sutraSprint.myLeague";
/* my place on the board, to show how it moved since yesterday */
const MY_RANK_KEY = "sutraSprint.myRank";
/* the kinds the Play tab can be narrowed to, and which the small cards are */
type GameFilter = "all" | "friends" | "action" | "puzzle";
const GAME_FILTERS: { id: GameFilter; icon: string; en: string; ja: string }[] = [
  { id: "all", icon: "", en: "All", ja: "ぜんぶ" },
  { id: "friends", icon: "👥", en: "With friends", ja: "友だちと" },
  { id: "action", icon: "⚡", en: "Action", ja: "アクション" },
  { id: "puzzle", icon: "🧩", en: "Puzzle", ja: "パズル" },
];
const GAME_KIND: Record<string, string> = { konbini: "action", crossword: "puzzle", memory: "puzzle", match: "puzzle", pop: "action", digitsum: "action" };

export function GameApp({
  initialProgress,
  dailyStreak,
  initialLang,
  initialBonusGems,
  dailyChestReward,
  initialTree,
  treeId,
  user,
  isAdmin = false,
  guest = false,
  overrides = {},
  classesEnabled = false,
}: {
  initialProgress: ProgressState;
  dailyStreak: number;
  initialLang?: "en" | "ja";
  initialBonusGems?: number;
  dailyChestReward?: number | null;
  /* the account's tree, and whose it is (keeps players on one device apart) */
  initialTree?: TreeState | null;
  treeId?: string;
  user: { name: string | null; email: string | null };
  /* Class-enquiry links show only once the owner's sheet (SHEET_WEBHOOK_URL) is configured, so a form never fails in front of a parent. */
  classesEnabled?: boolean;
  /* Server-resolved; the /admin page re-checks it, so this only decides
     whether the menu row is drawn. */
  isAdmin?: boolean;
  /* Playing without an account. Nothing is written to the server — progress
     lives in localStorage until they sign up — and the parts that are
     meaningless alone (friends, classes, leagues, the shop) stay hidden. */
  guest?: boolean;
  /* The admin's edits to lesson text, keyed by topic id. */
  overrides?: OverrideMap;
}) {
  const [progress, setProgress] = useState<ProgressState>(initialProgress);
  /* the app opens on the games menu: playing is the main thing. (A first-time
     visitor is sent to Home instead, where the guided tour runs: see the
     story effect below.) */
  const [view, setViewRaw] = useState<View>("games");
  /* every screen change slides: deeper screens come in from the right,
     going back slides from the left (see util.transition) */
  const viewRef = useRef<View>("games");
  const DEPTH: Partial<Record<View, number>> = { home: 0, games: 1, topic: 1, stagemap: 2, practice: 3 };
  const setView = useCallback((next: View) => {
    const from = viewRef.current;
    if (from === next) return;
    const back = (DEPTH[next] ?? 2) < (DEPTH[from] ?? 2) || next === "home";
    viewRef.current = next;
    transition(() => flushSync(() => setViewRaw(next)), back ? "back" : "forward");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* the boxes of one digit in the Digit-Sum Square, for the "here is the design" line */
  const drawSquareCells = (t: number) => {
    const out: string[] = [];
    for (let r = 1; r <= 9; r++) for (let c = 1; c <= 9; c++) if (1 + ((r * c - 1) % 9) === t) out.push(`${r}×${c}`);
    return out.join("  ");
  };
  const GAME_VIEWS: View[] = ["match", "memory", "quick", "ttt", "pop", "runner", "race", "sushi", "castle", "konbini", "crossword", "crossmath", "rhythm", "ninja", "party", "space", "river", "slide"];
  const [quickId, setQuickId] = useState<string>("digitsum");
  const [delAsk, setDelAsk] = useState(false);
  const [delBusy, setDelBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [skinsOpen, setSkinsOpen] = useState(false);
  const [bonusGems] = useState(initialBonusGems || 0);
  const [chestReward, setChestReward] = useState<number | null>(dailyChestReward ?? null);
  const [chestOpened, setChestOpened] = useState(false);
  const theme = useTheme();
  const skin = useSkins();
  const langHook = useLang(initialLang);
  const lang: Lang = langHook.lang;
  const t = UI[lang];
  const [currentTopicId, setCurrentTopicId] = useState<string | null>(null);
  /* Admin edits to lesson prose sit over the code's defaults. Applied here,
     once, so the lesson page, the hint sheet and the recap all agree. */
  const [ovr, setOvr] = useState<OverrideMap>(overrides);
  const currentTopic: Topic | null = currentTopicId
    ? applyOverride(TOPIC_BY_ID[currentTopicId], ovr[currentTopicId])
    : null;
  async function saveOverride(topicId: string, data: TopicOverride) {
    const res = await saveTopicOverrideAction(topicId, data);
    if (res.ok) {
      setOvr((m) => ({ ...m, [topicId]: res.data }));
      spawnToast(lang === "ja" ? "保存しました" : "Saved", null);
    } else {
      spawnToast(res.error ?? "Could not save", null);
    }
    return res.ok;
  }

  const [hearts, setHearts] = useState(5);
  const [bestStreakEver, setBestStreakEver] = useState(0);
  const [, setGemPop] = useState(false);   /* the header shows cards now; kept for the gem toast timing */
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardData | null>(null);
  /* my league on the League button: remembered on this phone and checked at
     most twice a day (and whenever the board is opened), so Home costs no
     extra server time */
  const [myLeague, setMyLeague] = useState<number | null>(null);
  useEffect(() => {
    if (guest) return;
    let stale = true;
    try {
      const c = JSON.parse(localStorage.getItem(MY_LEAGUE_KEY) || "null") as { tier: number | null; at: number } | null;
      if (c) { stale = Date.now() - c.at > 12 * 3600_000; const t0 = setTimeout(() => setMyLeague(c.tier), 0); if (!stale) return () => clearTimeout(t0); }
    } catch {}
    if (!stale) return;
    const t1 = setTimeout(() => { leaderboardAction().then(setLeaderboard).catch(() => {}); }, 4000);
    return () => clearTimeout(t1);
  }, [guest]);
  useEffect(() => {
    if (!leaderboard || guest) return;
    const tier = leaderboard.me?.position ? leaderboard.me.league : null;
    const t0 = setTimeout(() => setMyLeague(tier), 0);
    try { localStorage.setItem(MY_LEAGUE_KEY, JSON.stringify({ tier, at: Date.now() })); } catch {}
    /* places gained or lost since yesterday: the first place seen today is
       measured against the last one seen on an earlier day */
    const pos = leaderboard.me?.position ?? null;
    let move = 0;
    if (pos) {
      try {
        const day = todayKey();
        const r = JSON.parse(localStorage.getItem(MY_RANK_KEY) || "null") as { day: string; pos: number; base: number } | null;
        const base = !r ? pos : r.day !== day ? r.pos : r.base;
        localStorage.setItem(MY_RANK_KEY, JSON.stringify({ day, pos, base }));
        move = base - pos;
      } catch {}
    }
    const t1 = setTimeout(() => setRankMove(move), 0);
    return () => { clearTimeout(t0); clearTimeout(t1); };
  }, [leaderboard, guest]);
  /* shown on the League button: ▲2 (up two places) or ▼1 */
  const [rankMove, setRankMove] = useState(0);
  useEffect(() => {
    if (guest) return;
    try {
      const r = JSON.parse(localStorage.getItem(MY_RANK_KEY) || "null") as { day: string; pos: number; base: number } | null;
      if (!r || r.day !== todayKey()) return;
      const t0 = setTimeout(() => setRankMove(r.base - r.pos), 0);
      return () => clearTimeout(t0);
    } catch {}
  }, [guest]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  useEffect(() => {
    dailyStatusAction(myTimeZone()).then(setDailyStatus).catch(() => {});
    dailyWinnersAction(myTimeZone()).then(setDailyWinners).catch(() => {}).finally(() => setDailyWinnersLoaded(true));
  }, []);
  /* until the first answer about today's winners is back, their card shows
     grey placeholder rows instead of popping in late */
  const [dailyWinnersLoaded, setDailyWinnersLoaded] = useState(false);

  /* the streak the next gem chest opens at: day 5, day 7, then every 7th day */
  const nextChestDay = (n: number) => (n < 5 ? 5 : n < 7 ? 7 : (Math.floor(n / 7) + 1) * 7);
  /* the Daily tab: today's winners, plus a Start button until today's
     challenge is played (then the result). Opening it never starts the timed
     quiz by itself, so it is safe to open just to look at the winners. */
  /* the Dojo tab: Speed Quiz, Magic Tricks and the Matchstick Puzzles in one place.
     A drill opened from it comes back to it. */
  const fromTrainRef = useRef(false);
  function openTrain() {
    setLeaderboardOpen(false);
    fromTrainRef.current = false;
    setView("train");
  }
  function trainGo(go: () => void) {
    return () => { fromTrainRef.current = true; go(); };
  }
  function openMagic() {
    if (guestLocked("tricks")) return;
    setTrickId(null);
    setView("tricks");
  }
  function openDojo() {
    if (guestLocked("arena")) return;
    refreshShop();
    loadPuzzle(dojoResumeIdx());
    setView("arena");
  }
  function openDailyTab() {
    if (guestLocked("daily")) return;
    setDailyQs([]);
    setDailyDone(null);
    setDailyErr(false);
    dailyWinnersAction(myTimeZone()).then(setDailyWinners).catch(() => {});
    /* the app was left open past 9:00: today's status is a new one */
    if (dailyStatus?.day !== todayKey()) dailyStatusAction(myTimeZone()).then(setDailyStatus).catch(() => {});
    setView("daily");
  }
  /* One attempt a day. Every answer is saved on the server as it is tapped, so
     leaving (or closing the app) and coming back carries on at the next
     question. The tapped answer is also noted on this device until the server
     has it: closing the app at once, or losing the connection, cannot undo it. */
  const DAILY_PENDING = "sutraSprint.dailyPending";
  async function saveDailyAnswer(st: DailyStatus, idx: number, ok: boolean): Promise<DailyStatus> {
    try { localStorage.setItem(DAILY_PENDING, JSON.stringify({ at: st.startedAt, idx, ok })); } catch {}
    for (let tries = 0; ; tries++) {
      try {
        const next = await answerDailyAction(st.day, idx, ok, myTimeZone());
        try { localStorage.removeItem(DAILY_PENDING); } catch {}
        return next;
      } catch (e) {
        if (tries >= 2) throw e;
        await new Promise((r) => setTimeout(r, 700));
      }
    }
  }
  function finishDaily(st: DailyStatus) {
    const total = st.total;
    track("daily_done", { score: st.points, correct: st.correct, questions: total, secs: st.startedAt ? Math.round((Date.now() - st.startedAt) / 1000) : 0 });
    setDailyDone({ points: st.points, correct: st.correct });
    dailyWinnersAction(myTimeZone()).then(setDailyWinners).catch(() => {});
    if (st.correct >= 6) confetti.burstCenter();
    waterMyTree();
  }
  async function startDaily() {
    if (dailyStatus?.played || dailyBusy) return;
    setDailyBusy(true);
    setDailyErr(false);
    try {
      let st = await startDailyAction(myTimeZone());
      try {
        const left = JSON.parse(localStorage.getItem(DAILY_PENDING) || "null") as { at: number; idx: number; ok: boolean } | null;
        if (left && !st.played && left.at === st.startedAt && left.idx === st.answered) {
          st = await saveDailyAnswer(st, left.idx, left.ok);
          if (st.played) finishDaily(st);
        }
      } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
      setDailyStatus(st);
      setDailyPick(null);
      if (!st.played) {
        setDailyDone(null);
        setDailyQs(dailyQuestions(st.day));
      }
      setView("daily");
    } catch {
      setDailyErr(true);
    } finally {
      setDailyBusy(false);
    }
  }

  async function onDailyPick(v: number) {
    const st = dailyStatus;
    if (dailyPick !== null || !st || st.played) return;
    const idx = st.answered;
    const ok = v === dailyQs[idx].problem.answer;
    setDailyPick(v);
    const saving = saveDailyAnswer(st, idx, ok);
    if (ok) {
      sound.correct();
      haptic(14);
    } else {
      sound.wrong();
      haptic([20, 40, 20]);
    }
    try {
      const [next] = await Promise.all([saving, new Promise((r) => setTimeout(r, 750))]);
      setDailyStatus(next);
      setDailyPick(null);
      if (next.played) finishDaily(next);
    } catch {
      /* not saved (no connection): back to the lobby, where Continue sends it */
      setDailyQs([]);
      setDailyPick(null);
      setDailyErr(true);
    }
  }

  async function toggleLeaderboard() {
    const next = !leaderboardOpen;
    setLeaderboardOpen(next);
    if (next) {   /* fresh every time: a lesson you just cleared should show */
      setLeaderboardLoading(!leaderboard);
      try {
        const data = await leaderboardAction();
        setLeaderboard(data);
      } finally {
        setLeaderboardLoading(false);
      }
    }
  }
  /* Decorative particles. Seeded rather than random so the server and the
     client draw the same ones — that is what let this stop being a mount
     effect that set state. Nobody can tell seeded confetti from random. */
  const sparkles = useMemo(() => {
    const rnd = seededRandom(0x5ea1);
    const r = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
    return Array.from({ length: 14 }, () => ({ left: r(0, 98), top: r(0, 96), delay: rnd() * 6, size: 10 + rnd() * 14 }));
  }, []);
  const [toasts, setToasts] = useState<{ id: number; x: number; y: number; text: string }[]>([]);
  const toastIdRef = useRef(0);

  const confetti = useConfetti();
  const sound = useSound();
  const practiceCardRef = useRef<HTMLDivElement | null>(null);
  const puzzleSvgRef = useRef<SVGSVGElement | null>(null);
  const typeInputRef = useRef<HTMLInputElement | null>(null);

  /* 🌳 my tree: a cleared stage, a finished Daily Challenge or a finished
     round of misses is one drop of water */
  const { tree, droop: treeThirsty, water, reveal: revealTree, openGift: openTreeGift } = useTree(guest ? null : treeId ?? null, initialTree ?? null);
  const [treeOpen, setTreeOpen] = useState(false);
  function waterMyTree(toast = true) {
    const full = !!tree && tree.drops >= TREE_DROPS;
    const s = water();
    if (!toast || full) return;
    setTimeout(() => spawnToast(lang === "ja" ? `💧 木に水をあげたよ！ ${s.drops}/${TREE_DROPS}` : `💧 You watered your tree! ${s.drops}/${TREE_DROPS}`, null), 1200);
  }
  function spawnToast(text: string, fromEl: HTMLElement | null) {
    const r = fromEl?.getBoundingClientRect();
    const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
    const y = r ? r.top : window.innerHeight / 3;
    const id = ++toastIdRef.current;
    setToasts((t) => [...t, { id, x, y, text }]);
    setTimeout(() => setToasts((t) => t.filter((tt) => tt.id !== id)), 1000);
  }

  /* 🎄 December: snowballs instead of leaves (set after mount, so the
     server's page and the first client render agree) */
  const [xmas, setXmas] = useState(false);
  useEffect(() => { const t0 = setTimeout(() => setXmas(isXmasSeason(Date.now())), 0); return () => clearTimeout(t0); }, []);
  const sparkleGlyphs = xmas ? ["❄", "✦", "⭐", "❅", "✧"] : ["✦", "✧", "⋆", "✺", "✴"];

  const sakura = useMemo(() => {
    const rnd = seededRandom(0x5a4a);
    const r = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
    return Array.from({ length: 10 }, () => ({
      left: r(0, 96), delay: rnd() * 8, duration: 9 + rnd() * 6, size: 34 + rnd() * 18, sway: r(-40, 40),
    }));
  }, []);

  const li = useMemo(() => levelInfo(progress), [progress]);
  /* Great Minds cards: the header shows how many you have; every new level
     wins one (once per level — progression.ts keeps track). */
  const [cardCount, setCardCount] = useState(0);
  const [cardPop, setCardPop] = useState(false);
  useEffect(() => {
    const read = () => setCardCount(Object.keys(ownedCards()).length);
    const t0 = setTimeout(read, 0);
    const onCard = () => { read(); setCardPop(true); setTimeout(() => setCardPop(false), 400); };
    window.addEventListener("vedank:card", onCard);
    return () => { clearTimeout(t0); window.removeEventListener("vedank:card", onCard); };
  }, []);
  useEffect(() => {
    const won = awardLevelCards(li.level);
    /* after the level-up fanfare, one card at a time. Not cancelled on
       cleanup: the card is already saved, so its popup must still show. */
    won.forEach((w, i) => setTimeout(() => window.dispatchEvent(new CustomEvent("vedank:card", { detail: { card: w.card, reason: "level", level: w.level } })), 1600 + i * 300));
  }, [li.level]);
  const gems = useMemo(() => totalGems(progress) + bonusGems, [progress, bonusGems]);
  const solvedCount = Object.values(progress.arena.solved).filter(Boolean).length;
  const bossClears = useMemo(
    () => Object.values(progress.topics).filter((p) => p.cleared >= STAGE_COUNT).length,
    [progress]
  );
  const activeSkin = SKINS.find((s) => s.id === skin.skinId) || SKINS[0];

  /* The buddy: floats over the app, speaks only when something just happened. */
  const buddy = useBuddy();
  /* The quote in the Home banner is the quote of the day: it changes once a
     day, not on each visit, tap or turn of the banner. Read after mount, as
     the day depends on the player's clock. */
  const [quote, setQuote] = useState<Quote | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setQuote(quoteOfTheDay()), 0);
    return () => clearTimeout(id);
  }, []);
  const ja = lang === "ja";
  const sayLine = useCallback(
    (key: Parameters<typeof line>[0]) => {
      buddy.speak(line(key, ja));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ja, buddy.speak]
  );

  const rank = lang === "ja" ? RANKS_JA[li.rank] || li.rank : li.rank;

  /* ---------- engagement loop: shop wallet, mistake review ---------- */
  const [inventory, setInventory] = useState<InventoryState | null>(null);
  const [gemBalance, setGemBalance] = useState<number | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const [shopBusy, setShopBusy] = useState<string | null>(null);
  const [shopNote, setShopNote] = useState<string | null>(null);
  const [reviewCount, setReviewCount] = useState(0);
  const [reviewStats, setReviewStats] = useState<ReviewStats | null>(null);
  const [reviewQueue, setReviewQueue] = useState<Problem[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [reviewOptions, setReviewOptions] = useState<number[]>([]);
  const [reviewFeedback, setReviewFeedback] = useState<"ok" | "bad" | null>(null);
  const [reviewFixed, setReviewFixed] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  /* correct answers are tallied per stage and reported once at the end rather
     than one round trip per question */
  /* consecutive misses on the current question, so the buddy escalates its help */
  const wrongRunRef = useRef(0);

  async function refreshShop() {
    try {
      const st = await shopStateAction();
      setInventory(st.inventory);
      setGemBalance(st.balance);
    } catch {}
  }
  async function refreshReview() {
    try {
      const r = await reviewListAction();
      setReviewCount(r.total);
      setReviewStats(r.stats);
    } catch {}
  }

  /* A quote once, a beat after the app settles, so a first-time player sees what
     the buddy does instead of having to guess that it is tappable. */
  /* The language can settle after mount (a saved preference), so the first
     quote reads it from a ref at speaking time, and a language switch clears
     whatever the buddy was saying — no Japanese bubble on an English screen. */
  const langRef = useRef(lang);
  useEffect(() => {
    if (langRef.current !== lang) buddy.quiet();
    langRef.current = lang;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  /* One parallel load on mount; each value is also refreshed by the action that
     changes it, so the panels never show a stale number. The alive flag keeps a
     slow response from setting state on an unmounted component. */
  useEffect(() => {
    if (guest) return;            /* nothing of this exists without an account */
    let alive = true;
    (async () => {
      try {
        const [sh, rv, fr] = await Promise.all([
          shopStateAction(), reviewListAction(), friendsAction(),
        ]);
        if (!alive) return;
        setInventory(sh.inventory);
        setGemBalance(sh.balance);
        setReviewCount(rv.total);
        setReviewStats(rv.stats);
        setFriends(fr.friends);
        setDuels(fr.duels);
        setPendingDuels(fr.pending);
        refreshClasses();
        refreshComps();
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, [guest]);


  async function onBuy(itemId: string) {
    setShopBusy(itemId);
    setShopNote(null);
    const res = await buyItemAction(itemId);
    if (res.ok) {
      setInventory(res.inventory ?? null);
      setGemBalance(res.balance ?? null);
      sound.correct();
      const item = SHOP_ITEMS.find((i) => i.id === itemId);
      spawnToast(`${item?.icon ?? "⭕"} ${lang === "ja" ? "購入しました" : "Bought!"}`, null);
    } else {
      setShopNote(res.error ?? null);
      sound.wrong();
    }
    setShopBusy(null);
  }

  /* ---------- classroom (the child's side) ---------- */
  type Enrolled = Membership;
  const [classOpen, setClassOpen] = useState(false);
  const [enrolled, setEnrolled] = useState<Enrolled[]>([]);
  const [teachingCount, setTeachingCount] = useState(0);
  const [classCode, setClassCode] = useState("");
  const [classNote, setClassNote] = useState<string | null>(null);

  async function refreshClasses() {
    try {
      const r = await myClassesAction();
      setEnrolled(r.enrolled);
      setTeachingCount(r.teaching.length);
    } catch {}
  }

  async function onJoinClass() {
    if (!classCode.trim()) return;
    const res = await joinClassAction(classCode);
    if (res.ok) {
      track("join_class", { method: "code" });
      setClassCode("");
      setClassNote(ja ? `${res.name} に参加しました！` : `Joined ${res.name}!`);
      sound.correct();
      refreshClasses();
    } else {
      setClassNote(res.error ?? null);
      sound.wrong();
    }
  }

  /* The assignment the child should see, if a teacher has set one. */
  const assignment = enrolled.find((e) => e.assignedTopicId);
  const assignedTopic = assignment ? TOPIC_BY_ID[assignment.assignedTopicId!] : undefined;

  /* ---------- competitions (the student's side) ---------- */
  const [comps, setComps] = useState<CompetitionSummary[]>([]);
  const [compQs, setCompQs] = useState<CompQuestion[]>([]);
  const [compAnswers, setCompAnswers] = useState<(number | null)[]>([]);
  const [compIdx, setCompIdx] = useState(0);
  const [compId, setCompId] = useState<string | null>(null);
  const [compName, setCompName] = useState("");
  const [compEndsAt, setCompEndsAt] = useState<number | null>(null);
  const [compLeft, setCompLeft] = useState(0);
  const [compResult, setCompResult] = useState<{ correct: number; total: number; score: number; rank: number } | null>(null);
  const [compBoard, setCompBoard] = useState<{ name: string; rows: CompRow[] } | null>(null);
  const compSubmittedRef = useRef(false);

  const liveComps = comps.filter((c) => c.status === "live" && c.myScore === null);

  /* Competitions split by where they came from: the class sheet shows class
     races, the friends sheet shows friends races. */
  const classComps = comps.filter((c) => c.scope !== "friends");
  const friendComps = comps.filter((c) => c.scope === "friends");
  const myLiveRace = friendComps.find((c) => c.hostedByMe && c.status === "live") ?? null;

  const [raceFormOpen, setRaceFormOpen] = useState(false);
  const [raceName, setRaceName] = useState("");
  const [raceLevel, setRaceLevel] = useState("easy");
  const [raceMinutes, setRaceMinutes] = useState(3);
  const [raceNote, setRaceNote] = useState<string | null>(null);

  async function onHostRace() {
    const name = raceName.trim() || (lang === "ja" ? "フレンド対決" : "Friends race");
    const res = await createFriendCompetitionAction(name, raceLevel, raceMinutes * 60);
    if (!res.ok) {
      setRaceNote(res.error ?? null);
      return;
    }
    setRaceNote(null);
    setRaceName("");
    setRaceFormOpen(false);
    await refreshComps();
  }

  const [copiedRace, setCopiedRace] = useState<string | null>(null);
  async function onShareRace(id: string) {
    const url = `${SITE_URL}/r/${id}`;
    const text = lang === "ja" ? "レースに参加してね！" : "Race me on VedAnk Sprint!";
    /* The native sheet where there is one — on a phone this is the difference
       between sharing and copy-then-hunt-for-the-app. */
    try {
      if (navigator.share) {
        await navigator.share({ title: "VedAnk Sprint", text, url });
        return;
      }
    } catch {
      return; /* the user dismissed the sheet */
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedRace(id);
      setTimeout(() => setCopiedRace(null), 1600);
    } catch {}
  }

  /* Rematch: a duel's score is fixed when it is created, so a rematch is not
     a row to insert — it is "play Blitz now at that level, and send the
     result to that person". Remember who, then fire it off when the run ends. */
  const rematchRef = useRef<{ id: string; name: string } | null>(null);
  function onRematch(friendId: string, name: string, level: number) {
    rematchRef.current = { id: friendId, name };
    setFriendsOpen(false);
    startBlitz(level);
  }

  async function onEndRace(id: string) {
    await endCompetitionAction(id);
    await refreshComps();
  }

  async function refreshComps() {
    try {
      setComps((await competitionsAction()).rows);
    } catch {}
  }

  async function beginCompetition(c: CompetitionSummary) {
    const res = await startCompetitionAction(c.id);
    if (!res.ok) {
      setClassNote(res.error);
      return;
    }
    compSubmittedRef.current = false;
    setCompId(c.id);
    setCompName(res.name);
    setCompQs(res.questions);
    setCompAnswers(new Array(res.questions.length).fill(null));
    setCompIdx(0);
    setCompResult(null);
    setCompEndsAt(Date.now() + res.durationSec * 1000);
    setCompLeft(res.durationSec * 1000);
    setClassOpen(false);
    setFriendsOpen(false);
    setView("comp");
  }

  /* One submit per attempt, whether it comes from the last question or the
     clock running out. */
  const finishCompetition = useCallback(
    async (answers: (number | null)[]) => {
      if (!compId || compSubmittedRef.current) return;
      compSubmittedRef.current = true;
      setCompEndsAt(null);
      const res = await submitCompetitionAction(compId, answers);
      if (res.ok) {
        setCompResult({
          correct: res.correct ?? 0,
          total: answers.length,
          score: res.score ?? 0,
          rank: res.rank ?? 0,
        });
        confetti.burstCenter(120, 0.5);
        sound.levelUp();
      }
      refreshComps();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compId]
  );

  /* The clock. Server-side elapsed is what actually counts; this is the display
     and the auto-submit. */
  useEffect(() => {
    if (view !== "comp" || compEndsAt === null) return;
    const id = setInterval(() => {
      const left = compEndsAt - Date.now();
      setCompLeft(Math.max(0, left));
      if (left <= 0) finishCompetition(compAnswers);
    }, 200);
    return () => clearInterval(id);
  }, [view, compEndsAt, compAnswers, finishCompetition]);

  function onCompPick(value: number) {
    const next = [...compAnswers];
    next[compIdx] = value;
    setCompAnswers(next);
    sound.click();
    if (compIdx + 1 >= compQs.length) finishCompetition(next);
    else setCompIdx(compIdx + 1);
  }

  async function openCompBoard(id: string) {
    const res = await competitionBoardAction(id);
    if (res.ok) setCompBoard({ name: res.name ?? "", rows: res.rows ?? [] });
    else setClassNote(res.error ?? null);
  }

  /* ---------- friends & duels ---------- */
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [friendCode, setFriendCode] = useState<string | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [duels, setDuels] = useState<ChallengeRow[]>([]);
  const [pendingDuels, setPendingDuels] = useState(0);
  const [addCode, setAddCode] = useState("");
  const [friendNote, setFriendNote] = useState<string | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  /* set while a Blitz run is answering a specific duel */
  const [activeDuelId, setActiveDuelId] = useState<string | null>(null);
  const [duelResult, setDuelResult] = useState<{ won: boolean; opponent: string } | null>(null);

  const openDuels = duels.filter((d) => d.incoming && d.status === "open");

  async function refreshFriends() {
    try {
      const r = await friendsAction();
      setFriends(r.friends);
      setDuels(r.duels);
      setPendingDuels(r.pending);
    } catch {}
  }

  async function openFriends() {
    setFriendsOpen(true);
    setFriendNote(null);
    refreshFriends();
    if (!friendCode) {
      try {
        setFriendCode((await friendCodeAction()).code);
      } catch {}
    }
  }

  async function onAddFriend() {
    const code = addCode.trim();
    if (!code) return;
    const res = await addFriendAction(code);
    if (res.ok) {
      setAddCode("");
      setFriendNote(lang === "ja" ? `${res.name} を追加しました！` : `Added ${res.name}!`);
      sound.correct();
      refreshFriends();
    } else {
      setFriendNote(res.error ?? null);
      sound.wrong();
    }
  }

  async function copyFriendCode() {
    if (!friendCode) return;
    try {
      await navigator.clipboard.writeText(friendCode);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 1800);
    } catch {}
  }

  /* Sending your just-finished Blitz score as a duel. */
  async function onChallenge(friendId: string) {
    const res = await challengeAction(friendId, blitzScore, blitzLevelRef.current);
    if (res.ok) {
      spawnToast(lang === "ja" ? "対戦を送りました！" : "Duel sent!", null);
      sound.correct();
      setFriendsOpen(false);
      setBlitzOver(false);
      goHome();
      refreshFriends();
    } else {
      setFriendNote(res.error ?? null);
    }
  }

  /* Accepting: the next Blitz run settles this duel. */
  function acceptDuel(d: ChallengeRow) {
    setActiveDuelId(d.id);
    setDuelResult(null);
    setFriendsOpen(false);
    /* Same level the challenger played, so the two scores mean the same thing. */
    startBlitz(d.level);
  }

  /* ---------- mistake review ----------
     Pays out through the daily quest rather than per fix: fixMistakeAction is a
     client-trusted call, so a per-fix gem reward would be a forgeable faucet. */
  function dealReviewQuestion(queue: Problem[], idx: number) {
    const p = queue[idx];
    if (!p) return;
    setReviewOptions(shuffle([p.answer, ...makeDistractors(p.answer, 3)]));
  }

  async function startReview() {
    const { rows } = await reviewListAction();
    if (!rows.length) return;
    const queue: Problem[] = rows.map((r) => ({ prompt: r.prompt, answer: r.answer }));
    setReviewQueue(queue);
    setReviewIdx(0);
    setReviewFixed(0);
    setReviewFeedback(null);
    dealReviewQuestion(queue, 0);
    setView("review");
  }

  function onReviewAnswer(v: number) {
    const p = reviewQueue[reviewIdx];
    if (!p || reviewFeedback) return;
    const ok = v === p.answer;
    setReviewFeedback(ok ? "ok" : "bad");
    if (ok) {
      sound.correct();
      haptic(15);
      confetti.burstFromEl(practiceCardRef.current, 16);
      setReviewFixed((n) => n + 1);
      sayLine("reviewFixed");
      fixMistakeAction(p.prompt).then(refreshReview).catch(() => {});
    } else {
      sound.wrong();
      haptic([25, 45, 25]);
    }
    setTimeout(() => {
      setReviewFeedback(null);
      const next = reviewIdx + 1;
      if (next >= reviewQueue.length) {
        confetti.burstCenter(90, 0.45);
        sayLine("reviewDone");
        waterMyTree();
        goHome();
        return;
      }
      setReviewIdx(next);
      dealReviewQuestion(reviewQueue, next);
    }, ok ? 700 : 1400);
  }

  /* share sheet: every header stat and the blitz result open it focused on that number */
  const [shareOpen, setShareOpen] = useState(false);
  const [shareFocus, setShareFocus] = useState<ShareFocus>("level");
  function openShare(f: ShareFocus) {
    setShareFocus(f);
    setShareOpen(true);
  }
  const achievementCtx = useMemo(
    () => ({ progress, level: li.level, gems, dailyStreak, bestStreakEver, solvedCount, totalPuzzles: PUZZLES.length, bossClears }),
    [progress, li.level, gems, dailyStreak, bestStreakEver, solvedCount, bossClears]
  );
  const unlockedAchievements = useMemo(
    () => ACHIEVEMENTS.filter((a) => a.isUnlocked(achievementCtx)).length,
    [achievementCtx]
  );

  /* set by Back out of a lesson; any other way home starts on the usual tab */
  const [homeFocus, setHomeFocus] = useState<string | null>(null);
  function goHome() {
    fromTrainRef.current = false;
    setHomeFocus(null);
    /* already on Home (say, on the Learn tab): Home still means "back to the
       start" — the Play tab, at the top */
    if (viewRef.current === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setView("home");
  }
  function openTopic(id: string) {
    if (guest && TOPICS.findIndex((t) => t.id === id) >= GUEST_TOPICS) { setLockOpen("topic"); track("locked_tap", { topic: id }); return; }
    track("topic_open", { topic: TOPICS.find((t) => t.id === id)?.title ?? id });
    setCurrentTopicId(id);
    setView("topic");
  }
  function openStageMap(id: string) {
    setCurrentTopicId(id);
    setView("stagemap");
  }

  const headerTitle =
    view === "quick"
      ? (lang === "ja" ? quickGame(quickId)?.nameJa : quickGame(quickId)?.name) ?? t.headerTitles.quick
      : t.headerTitles[view];
  const headerSub = view === "games" ? (lang === "ja" ? "スプリント" : "Sprint")
    : view === "home" ? (lang === "ja" ? "インド式数学" : "Vedic Math") : headerTitle;
  /* how wide that line is, in font sizes: a Japanese letter is a full one */
  const headerEm = [...headerSub].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 1.05 : /[A-Z]/.test(ch) ? 0.78 : 0.62), 0).toFixed(1);

  /* Guests get a taste — the first two topics, Blitz, Game of the Day and
     three shelf games — and a lock everywhere else. Everything is one tap
     from a sign-up that keeps their progress. */
  const GUEST_GAMES = new Set(["match", "memory", "pop", "runner", "race", "sushi", "castle", "konbini", "crossword", "crossmath", "rhythm", "ninja", "space", "river", "slide"]);
  const [lockOpen, setLockOpen] = useState<string | null>(null);
  /* a room code from a shared ?rr= link, handed to the race view once */
  const [raceJoinCode, setRaceJoinCode] = useState<string | null>(null);
  /* the same for a party room (?pr=CODE): tug of war, buzzer quiz, boss battle */
  const [partyJoinCode, setPartyJoinCode] = useState<string | null>(null);
  /* the pinned "join a friend's room" bar on the games menu */
  const [joinBarCode, setJoinBarCode] = useState("");
  /* the multiplayer lobby (no room open) is showing: its code field sits in
     the bottom bar beside Back */
  const [partyLobby, setPartyLobby] = useState(false);
  const [partyCreate, setPartyCreate] = useState(false);
  function createFromBar() {
    if (guest) { setLockOpen("race-online"); return; }
    setPartyCreate(true);
    if (view !== "party") { gameFromHomeRef.current = false; setView("party"); }
  }
  /* the "friend's room" bar: make a new room, or type a code and join */
  const roomBar = (
    <div className="join-bar">
      <button className="join-bar-new" onClick={createFromBar} aria-label={ja ? "部屋を作る" : "New room"}>＋ {ja ? <>部屋<span className="join-bar-long">を作る</span></> : <>New<span className="join-bar-long"> room</span></>}</button>
      <input className="join-bar-input mono" value={joinBarCode} maxLength={4} placeholder={ja ? "コード" : "CODE"} inputMode="text" autoCapitalize="characters"
        autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" aria-label={ja ? "友だちの部屋コード" : "Friend's room code"}
        onChange={(e) => setJoinBarCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        onKeyDown={(e) => { if (e.key === "Enter") joinFromBar(); }} />
      <button className="join-bar-go" onClick={joinFromBar} disabled={joinBarCode.length !== 4}>{ja ? "参加 ▶" : "Join ▶"}</button>
    </div>
  );
  function joinFromBar() {
    if (joinBarCode.length !== 4) return;
    if (guest) { setLockOpen("race-online"); return; }
    setPartyJoinCode(joinBarCode);
    setJoinBarCode("");
    if (view !== "party") { gameFromHomeRef.current = false; setView("party"); }
  }
  /* the party game to show first — the arcade games open their own race */
  const [partyFirst, setPartyFirst] = useState<PartyGame>("tug");
  /* a notification for one multiplayer game: its modes open at once */
  const [partyOpen, setPartyOpen] = useState(0);
  function guestLocked(kind: string): boolean {
    if (!guest) return false;
    setLockOpen(kind);
    return true;
  }

  /* Every screen opens at its top. The page is one long scroll, so without
     this a lesson opened from the bottom of Home opened scrolled to its own
     bottom. Reset both the window and <main>, whichever is the scroller. */
  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector("main")?.scrollTo(0, 0);
  }, [view, currentTopicId]);

  /* activity sheet: one "app_open" row per visit */
  useEffect(() => { trackAppOpen({ level: li.level, gems, streak: dailyStreak }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* in the iOS / Android app: native back button, haptics, the daily reminder */
  useEffect(() => { initNativeApp(lang === "ja"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setNativeAtHome(view === "home"); }, [view]);
  useEffect(() => { setAudience({ signed_in: !guest, lang }); }, [guest, lang]);

  function handleBack() {
    /* party games: inside a game/room, Back goes to the party menu first */
    if (view === "party") {
      const ev = new CustomEvent("vedank:partyback", { cancelable: true });
      window.dispatchEvent(ev);
      if (!ev.defaultPrevented) { gameFromHomeRef.current = false; openGames(); }
      return;
    }
    if ((view === "blitz" || view === "tricks" || view === "arena") && fromTrainRef.current) {
      fromTrainRef.current = false; sprintRef.current = null; setSprintOver(null); setView("train"); return;
    }
    if (view === "practice") { openStageMap(currentTopicId!); }
    else if (view === "stagemap") { openTopic(currentTopicId!); }
    /* Out of a game goes back to the shelf, not all the way home — finishing
       one and wanting another is the common case. */
    else if (GAME_VIEWS.includes(view) && gameFromHomeRef.current) {
      /* launched from Home (today's game) — go back there */
      gameFromHomeRef.current = false; goHome();
    }
    else if (GAME_VIEWS.includes(view) || (view === "arena" && (sprintRef.current || sprintOver))) {
      sprintRef.current = null; setSprintOver(null); openGames();
    }
    else if (view === "topic" && currentTopicId) {
      /* out of a lesson: back to the learning map, at that lesson's stop */
      setHomeFocus(currentTopicId);
      setView("home");
    }
    else { goHome(); }
  }

  // Restore whatever screen the player was on before a refresh, instead of
  // always dropping them back at the home screen.
  /* eslint-disable react-hooks/set-state-in-effect -- restoring from
     localStorage has to happen after hydration: the server must render home,
     and only the browser knows where the player was. One-shot, not a cascade. */
  useEffect(() => {
    try {
      const savedTopic = localStorage.getItem("sutraSprint.navTopic");
      /* the app always opens on Play (the games menu); only the last lesson
         is remembered, so Home's "next lesson" and the map pick up from it */
      if (savedTopic) setCurrentTopicId(savedTopic);
    } catch {}
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    try {
      if (currentTopicId) localStorage.setItem("sutraSprint.navTopic", currentTopicId);
    } catch {}
  }, [view, currentTopicId]);

  // Make the phone/browser back gesture behave the same as the in-app back
  // arrow, instead of leaving the app or doing nothing.
  useEffect(() => {
    try {
      window.history.pushState({ appNav: true }, "");
    } catch {}
  }, [view]);

  useEffect(() => {
    function onPopState() {
      handleBack();
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, currentTopicId]);

  /* ================= PRACTICE ================= */
  const [curStage, setCurStage] = useState({ n: 1, qIndex: 0, correct: 0 });
  /* The auto-advance timer is created in the render *before* the answer that
     scheduled it was counted, so it must read the stage from here — reading
     `curStage` there dropped the last correct answer (3 hits scored as 2). */
  const curStageRef = useRef(curStage);
  useEffect(() => { curStageRef.current = curStage; }, [curStage]);
  /* How each question of the current stage went, so the run can be read at a
     glance while it is still happening rather than only in the result. */
  const [stageMarks, setStageMarks] = useState<(boolean | null)[]>([]);
  /* And what actually happened, so the result screen can show the questions
     back. Stars tell you how you did; this tells you what to fix. */
  type RunEntry = { prompt: string; answer: number; given: string; ok: boolean; timedOut: boolean };
  const [stageLog, setStageLog] = useState<RunEntry[]>([]);
  const [curProblem, setCurProblem] = useState<Problem | null>(null);
  const [curMode, setCurMode] = useState<Mode>("type");
  const [tileOptions, setTileOptions] = useState<number[]>([]);
  const [curSelection, setCurSelection] = useState<number | boolean | null>(null);
  const [tfShown, setTfShown] = useState(0);
  const [tfIsTrue, setTfIsTrue] = useState(true);
  /* the answer shown in a verify question ("175", "22 R 3") instead of tfShown */
  const [tfText, setTfText] = useState<string | null>(null);
  const [checkEnabled, setCheckEnabled] = useState(false);
  const [shakeQuestion, setShakeQuestion] = useState(false);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [shakeTile, setShakeTile] = useState(false);
  const [streakPop, setStreakPop] = useState(false);
  const [runs, setRuns] = useState(0);
  const [runReady, setRunReady] = useState(false);
  const [swingAnim, setSwingAnim] = useState<"hit" | "miss" | null>(null);
  const [comboStreak, setComboStreak] = useState(0);
  const [feedback, setFeedback] = useState<{ show: boolean; ok: boolean; t2: string; trick?: boolean; open?: boolean } | null>(null);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [fiftyLeft, setFiftyLeft] = useState(1);
  const [timerKey, setTimerKey] = useState(0);
  const [timerMs, setTimerMs] = useState(8000);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const questionStartRef = useRef<number>(0);
  const answeredRef = useRef(false);
  const advanceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasFeedbackRef = useRef(false);
  // the feedback banner sits directly on top of the footer rather than over it
  const footerRef = useRef<HTMLElement>(null);
  const [footerH, setFooterH] = useState(0);
  const [trickId, setTrickId] = useState<string | null>(null);
  const [trickStep, setTrickStep] = useState(0);
  const [trickNum, setTrickNum] = useState(0);

  const [dailyStatus, setDailyStatus] = useState<DailyStatus | null>(null);
  const [dailyWinners, setDailyWinners] = useState<DailyWinners | null>(null);
  const [dailyQs, setDailyQs] = useState<DailyQuestion[]>([]);
  /* the Daily tab (winners, Start or result) as opposed to the quiz running */
  const [dailyBusy, setDailyBusy] = useState(false);
  const [dailyErr, setDailyErr] = useState(false);
  const [dailyPick, setDailyPick] = useState<number | null>(null);
  const [dailyDone, setDailyDone] = useState<{ points: number; correct: number } | null>(null);
  const dailyTab = view === "daily" && (dailyQs.length === 0 || !!dailyDone || !!dailyStatus?.played);
  /* the season's music (on by default, December to 3 January) on the menus... */
  const onMenus = view === "home" || view === "games" || view === "train" || dailyTab;
  /* ...and in the games too, softer, except Rhythm Tap (its own music) */
  const musicHere = view !== "rhythm";
  useEffect(() => { if (isMusicSeason(Date.now()) && musicHere && sound.on) armXmasMusic(); else disarmXmasMusic(); }, [musicHere, sound.on]);
  useEffect(() => { setXmasQuiet(!onMenus); }, [onMenus]);
  /* which bottom-bar item is open, so it can be lit */
  const navAt = leaderboardOpen ? "rank" : dailyTab ? "daily" : view === "games" ? "play" : view === "train" ? "train" : "home";
  const [stageIntro, setStageIntro] = useState<number | null>(null);
  const isBoss = curStage.n === STAGE_COUNT;

  /* Boss wins drop a treasure chest the player taps open for the gems. */
  const [chestOpen, setChestOpen] = useState(false);
  const [stageResult, setStageResult] = useState<
    | null
    | { passed: boolean; stars: number; correct: number; gemsGained: number; n: number; isBoss: boolean }
  >(null);
  const [celebrate, setCelebrate] = useState<{ mood: "happy" | "excited"; title: string; body: string } | null>(null);

  /* Lessons should feel new every time: a question asked recently in this
     lesson (this visit or the last few, kept per lesson in this browser) is
     drawn again, up to a few tries, before one is allowed to repeat. */
  function freshProblem(topicId: string, make: () => Problem): Problem {
    const key = `sutraSprint.recentQ.${topicId}`;
    let recent: string[] = [];
    try { recent = JSON.parse(localStorage.getItem(key) || "[]"); } catch {}
    let p = make();
    for (let i = 0; i < 15 && recent.includes(p.prompt); i++) p = make();
    try { localStorage.setItem(key, JSON.stringify([...recent.filter((q) => q !== p.prompt), p.prompt].slice(-30))); } catch {}
    return p;
  }

  function newStageQuestion(topic: Topic, n: number, q: number) {
    wrongRunRef.current = 0;
    if (q === 0) stageMissRef.current = 0;
    const diff = STAGE_DIFF[n - 1] as Difficulty;
    /* design lessons: every question of a stage is a design to draw (join the
       digit sums on the circle, or colour the square), each on a different
       table / digit from the lesson's bag; DS(a × b) sums stay in Blitz and
       the daily mix */
    const problem = topic.draws
      ? topic.gen(diff, n)
      : freshProblem(topic.id, () => topic.gen(diff, n));
    const mode =
      n === 1
        ? weightedPick<Mode>([["type", 1], ["choice", 2], ["truefalse", 2]])
        : weightedPick<Mode>([
            ["type", 1],
            ["choice", 1],
            ["target", 2],
            ["truefalse", 1],
            ["arcade", 3],
            ["catch", 2],
            ["balloon", 2],
            ["numberline", 2],
          ]);
    /* Dev only: localStorage "dev.forceMode" = "catch" etc. forces a question style for testing. */
    let forced: Mode | null = null;
    if (process.env.NODE_ENV !== "production") { try { forced = localStorage.getItem("dev.forceMode") as Mode | null; } catch {} }
    /* A verify question is always "is this answer correct?". */
    const useMode: Mode = problem.draw ? "draw" : problem.verify ? "truefalse" : forced ?? mode;
    setCurProblem(problem);
    setCurMode(useMode);
    setCurSelection(null);
    setCheckEnabled(false);
    setWrongFlash(false);
    setSwingAnim(null);
    setRunReady(false);
    setEliminated([]);
    answeredRef.current = false;
    /* Verifying is three digit sums and a comparison, so it gets twice as long. */
    /* Drawing a design is ten digit sums and ten taps. */
    setTimerMs((problem.draw ? (problem.draw.shape === "square" ? 180 : 120) : problem.verify ? 60 + 15 * (n - 1) : 30 + 10 * (n - 1)) * 1000);
    setTimerKey((k) => k + 1);
    questionStartRef.current = Date.now();
    if (useMode === "choice") setTileOptions(shuffle([problem.answer, ...makeDistractors(problem.answer, 3)]));
    else if (useMode === "target" || useMode === "arcade" || useMode === "catch" || useMode === "balloon")
      setTileOptions(shuffle([problem.answer, ...makeDistractors(problem.answer, 5)]));
    else if (useMode === "numberline") setTileOptions(shuffle([problem.answer, ...makeDistractors(problem.answer, 4)]));
    else if (useMode === "truefalse") {
      const isTrue = Math.random() < 0.5;
      setTfIsTrue(isTrue);
      setTfShown(isTrue ? problem.answer : makeDistractors(problem.answer, 1)[0]);
      setTfText(problem.verify ? (isTrue ? problem.verify.right : problem.verify.wrong) : null);
    }
  }

  function startStage(n: number) {
    if (!currentTopic) return;
    if (!stageUnlocked(progress, currentTopic.id, n)) return;
    setCurStage({ n, qIndex: 0, correct: 0 });
    setStageMarks([]);
    setStageLog([]);
    setHearts(5);
    setRuns(0);
    setComboStreak(0);
    setFiftyLeft(1);
    newStageQuestion(currentTopic, n, 0);
    setView("practice");
    setStageIntro(n);
    setTimeout(() => setStageIntro(null), 900);
  }

  // Jump straight into practice for a given topic+stage, without relying on
  // currentTopic already being set (used by the home-screen "Continue" card).
  function continueStage(topicId: string, n: number) {
    const topic = TOPIC_BY_ID[topicId];
    if (!topic) return;
    if (!stageUnlocked(progress, topicId, n)) return;
    setCurrentTopicId(topicId);
    setCurStage({ n, qIndex: 0, correct: 0 });
    setStageMarks([]);
    setStageLog([]);
    setHearts(5);
    setRuns(0);
    setComboStreak(0);
    setFiftyLeft(1);
    newStageQuestion(topic, n, 0);
    setView("practice");
    setStageIntro(n);
    setTimeout(() => setStageIntro(null), 900);
  }

  const deadlineRef = useRef(0);
  const hintRemainingRef = useRef<number | null>(null);
  /* misses on ordinary sums in the stage being played: the second one opens
     the lesson's trick by itself */
  const stageMissRef = useRef(0);
  useEffect(() => {
    if (view !== "practice" || !curProblem) return;
    deadlineRef.current = Date.now() + timerMs;
    timeoutRef.current = setTimeout(() => handleTimeout(), timerMs);
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curProblem, view]);

  /* The lesson overlay stops the clock — both the one you see and the one
     that ends the question. Otherwise reading the method for twenty seconds
     times you out behind the sheet. */
  useEffect(() => {
    if (view !== "practice" || !curProblem || answeredRef.current) return;
    if (hintOpen) {
      if (timeoutRef.current) { clearTimeout(timeoutRef.current); timeoutRef.current = null; }
      hintRemainingRef.current = Math.max(0, deadlineRef.current - Date.now());
    } else if (hintRemainingRef.current !== null) {
      const left = hintRemainingRef.current;
      hintRemainingRef.current = null;
      deadlineRef.current = Date.now() + left;
      timeoutRef.current = setTimeout(() => handleTimeout(), left);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintOpen]);

  function useFiftyFifty() {
    if (fiftyLeft <= 0 || !curProblem) return;
    const wrongs = tileOptions.filter((o) => o !== curProblem.answer);
    setEliminated(shuffle(wrongs).slice(0, 2));
    setFiftyLeft(0);
    sound.click();
  }

  /* The free 50/50 is one per stage. Once it is gone, a bought token buys
     another use — the server decrements, so the count can't be wished into
     existence client-side. */
  async function useFiftyToken() {
    if (!curProblem || (inventory?.fiftyTokens ?? 0) <= 0) return;
    const res = await consumeItemAction("fifty");
    if (!res.ok) return;
    setInventory(res.inventory ?? null);
    const wrongs = tileOptions.filter((o) => o !== curProblem.answer);
    setEliminated(shuffle(wrongs).slice(0, 2));
    sound.click();
    haptic(12);
  }

  /* A hint reveals the sutra's steps for the question in front of you. */
  async function useHintToken() {
    if ((inventory?.hintTokens ?? 0) <= 0) return;
    const res = await consumeItemAction("hint");
    if (!res.ok) return;
    setInventory(res.inventory ?? null);
    setHintOpen(true);
    sound.click();
  }

  useEffect(() => {
    if (curMode === "type" && view === "practice") {
      typeInputRef.current?.focus();
    }
  }, [curMode, curProblem, view]);

  function resolveAnswer(ok: boolean, timedOut: boolean, given = "") {
    if (!curProblem) return;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    const elapsed = Date.now() - questionStartRef.current;
    const speedy = ok && !timedOut && elapsed <= timerMs * 0.45;
    setStageMarks((m) => {
      const next = [...m];
      next[curStage.qIndex] = ok;
      return next;
    });
    setStageLog((l) => [
      ...l,
      { prompt: curProblem.prompt, answer: curProblem.answer, given, ok, timedOut },
    ]);

    if (ok) {
      setCurStage((s) => {
        const correct = s.correct + 1;
        setBestStreakEver((b) => Math.max(b, correct));
        return { ...s, correct };
      });
      const nextCombo = comboStreak + 1;
      const tier = nextCombo >= 9 ? 3 : nextCombo >= 6 ? 2 : nextCombo >= 3 ? 1 : 0;
      const multiplier = tier + 1;
      setComboStreak(nextCombo);
      confetti.burstFromEl(practiceCardRef.current, 18 + tier * 8 + (speedy ? 12 : 0));
      if (tier > 0 && (nextCombo === 3 || nextCombo === 6 || nextCombo === 9)) sound.combo(tier);
      else sound.correct();
      if (nextCombo === 3) sayLine("combo3");
      else if (nextCombo === 6) sayLine("combo6");
      else if (speedy && nextCombo === 1) sayLine("speedy");
      haptic(tier > 0 ? [15, 30, 15, 30, 25] : 15);
      spawnToast(
        speedy
          ? `⚡ +${10 * multiplier} SPEED!`
          : tier > 0
          ? `+${10 * multiplier} 💎 COMBO x${multiplier}!`
          : "+10 💎",
        practiceCardRef.current
      );
      setStreakPop(true);
      setTimeout(() => setStreakPop(false), 220);
      setGemPop(true);
      setTimeout(() => setGemPop(false), 320);
      if (curMode === "arcade") {
        sound.hit();
        setSwingAnim("hit");
        setTimeout(() => setSwingAnim(null), 900);
        setTimeout(() => setRunReady(true), 700);
      }
      if (curMode === "catch") sound.flip();
    } else {
      /* Bank the miss for review. Silent on failure — a dropped mistake is a
         smaller problem than an interrupted question. */
      if (currentTopic) {
        /* a missed drawing has no single number to review later, and a
           "right or wrong?" check (5536 ÷ 7 = 790 R 6) has no single answer */
        if (!guest && !curProblem.draw && !curProblem.verify) recordMistakeAction(currentTopic.id, curProblem.prompt, curProblem.answer)
          .then(refreshReview)
          .catch(() => {});
      }
      /* First miss on a question gets a nudge; a second gets pointed at the
         lesson, and once tokens exist it mentions them instead of repeating. */
      wrongRunRef.current += 1;
      if (wrongRunRef.current === 1) sayLine("wrongOnce");
      else if (wrongRunRef.current === 2) sayLine("wrongTwice");
      else if (wrongRunRef.current >= 3 && (inventory?.hintTokens ?? 0) > 0) sayLine("hintNudge");
      setHearts((h) => Math.max(0, h - 1));
      setComboStreak(0);
      sound.wrong();
      haptic([25, 45, 25]);
      if (curMode === "type") setWrongFlash(true);
      else setShakeTile(true);
      setShakeQuestion(true);
      setTimeout(() => setShakeQuestion(false), 400);
      setTimeout(() => setShakeTile(false), 400);
      if (curMode === "arcade") {
        setSwingAnim("miss");
        setTimeout(() => setSwingAnim(null), 700);
      }
    }
    /* A verify question always explains the check, right or wrong. */
    const vq = curProblem.verify;
    const why = vq ? (tfIsTrue ? vq.whyRight : vq.whyWrong)[lang === "ja" ? 1 : 0] : "";
    const trickOffer = !ok && !vq && !curProblem.draw && !!currentTopic;
    if (trickOffer) stageMissRef.current += 1;
    const trickOpen = trickOffer && stageMissRef.current === 2;
    setFeedback({
      show: true,
      ok,
      /* a miss on an ordinary sum can show the lesson's shortcut: offered as
         a button the first time, opened by itself on the second miss of a
         stage (then the game waits for Continue) */
      trick: trickOffer,
      open: trickOpen,
      t2: vq ? `${timedOut ? "⏰ " : ""}${why}` : curProblem.draw ? (ok ? "" : `${timedOut ? "⏰ " : ""}${curProblem.draw.shape === "square" ? drawSquareCells(curProblem.draw.t) : Array.from({ length: 10 }, (_, i) => 1 + ((curProblem.draw!.t * (i + 1) - 1) % 9)).join(" → ")}`) : ok ? "" : `${timedOut ? "⏰ " : ""}${curProblem.prompt} = ${fmt(curProblem.answer)}`,
    });
    hasFeedbackRef.current = true;
    if (advanceTimeoutRef.current) clearTimeout(advanceTimeoutRef.current);
    if (curMode !== "arcade") {
      if (!trickOpen) advanceTimeoutRef.current = setTimeout(() => onFeedbackContinue(), vq ? (ok ? 3500 : 5000) : ok ? 1200 : trickOffer ? 3200 : 2000);
    }
  }

  function submitSelection(v: number | boolean) {
    if (!curProblem || answeredRef.current) return;
    answeredRef.current = true;
    setCurSelection(v);
    setCheckEnabled(true);
    sound.click();
    const ok = curMode === "truefalse" ? v === tfIsTrue : v === curProblem.answer;
    const given =
      curMode === "truefalse"
        ? v
          ? (lang === "ja" ? "正しい" : "True")
          : (lang === "ja" ? "誤り" : "False")
        : fmt(Number(v));
    setTimeout(() => resolveAnswer(ok, false, given), 220);
  }

  function checkPractice() {
    if (!curProblem || answeredRef.current) return;
    let ok: boolean;
    let given = "";
    if (curMode === "type") {
      const val = (typeInputRef.current?.value || "").trim().replace(/,/g, "");
      if (val === "") return;
      /* a digit sum of 9 is written 0, and a typed 9 means the same */
      ok = Number(val) === curProblem.answer || (currentTopic?.id === "digitsum" && curProblem.answer === 0 && Number(val) === 9);
      given = fmt(Number(val));
      typeInputRef.current?.blur();
    } else if (curMode === "truefalse") {
      if (curSelection === null) return;
      ok = curSelection === tfIsTrue;
      given = curSelection ? (lang === "ja" ? "正しい" : "True") : (lang === "ja" ? "誤り" : "False");
    } else {
      if (curSelection === null) return;
      ok = curSelection === curProblem.answer;
      given = fmt(Number(curSelection));
    }
    answeredRef.current = true;
    resolveAnswer(ok, false, given);
  }

  function handleTimeout() {
    if (!curProblem || answeredRef.current) return;
    answeredRef.current = true;
    if (curMode === "type") typeInputRef.current?.blur();
    resolveAnswer(false, true, lang === "ja" ? "時間切れ" : "out of time");
  }

  function addRun() {
    setRuns((r) => r + 1);
    setRunReady(false);
    sound.correct();
  }

  /* "See the trick" on a wrong answer: stop the countdown to the next
     question and open the lesson's steps in the banner */
  function openTrick() {
    if (advanceTimeoutRef.current) { clearTimeout(advanceTimeoutRef.current); advanceTimeoutRef.current = null; }
    setFeedback((f) => (f ? { ...f, open: true } : f));
    sound.click();
    track("trick_open", { topic: currentTopic?.id });
  }

  async function onFeedbackContinue() {
    // the scheduled timeout closes over a render where `feedback` was still null,
    // so the guard has to read the ref, which is set synchronously alongside it
    if (!hasFeedbackRef.current) return;
    hasFeedbackRef.current = false;
    if (advanceTimeoutRef.current) {
      clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    setFeedback(null);
    if (runReady) addRun();
    const stage = curStageRef.current;
    const nextIndex = stage.qIndex + 1;
    if (nextIndex >= QUESTIONS_PER_STAGE) {
      await finishStage();
    } else {
      setCurStage((s) => ({ ...s, qIndex: nextIndex }));
      if (currentTopic) newStageQuestion(currentTopic, stage.n, nextIndex);
    }
  }

  /* Try a save again a few times (5 s, 20 s, 60 s) — the result is already on
     screen, this only makes sure the server keeps the progress. */
  function retrySave(save: () => Promise<unknown>, attempt = 0) {
    const waits = [5000, 20000, 60000];
    if (attempt >= waits.length) return;
    setTimeout(() => { save().catch(() => retrySave(save, attempt + 1)); }, waits[attempt]);
  }
  async function finishStage() {
    if (!currentTopic) return;
    const { correct, n } = curStageRef.current;
    /* Same numbers either way: the server and the browser both call
       stageOutcome, so a guest's stars do not change when they sign up. */
    /* The result is worked out here with the same rule the server uses. For a
       signed-in player the server's answer is preferred, but a failed or slow
       save (weak signal, an expired session) must never leave the lesson
       stuck on its last question: after 6 s the local result is shown and the
       save keeps retrying in the background. */
    const local = stageOutcome(correct, n, topicProgressOf(progress, currentTopic.id).cleared);
    let result = local;
    if (!guest) {
      const topicId = currentTopic.id;
      try {
        result = await Promise.race([
          finishStageAction(topicId, n, correct),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000)),
        ]);
      } catch (e) {
        track("lesson_save_retry", { detail: String(e).slice(0, 60), topic: topicId, stage: n });
        retrySave(() => finishStageAction(topicId, n, correct));
      }
    }
    const levelBefore = li.level;

    setProgress((prev) => {
      const p = topicProgressOf(prev, currentTopic.id);
      const nextStars = { ...p.stageStars };
      if (result.stars > (nextStars[String(n)] || 0)) nextStars[String(n)] = result.stars;
      const nextCleared = result.justUnlocked ? n : p.cleared;
      const next: ProgressState = {
        ...prev,
        topics: { ...prev.topics, [currentTopic.id]: { cleared: nextCleared, stageStars: nextStars } },
      };
      if (levelInfo(next).level > levelBefore) {
        setTimeout(() => sound.levelUp(), 500);
        setTimeout(() => sayLine("levelUp"), 900);
      }
      return next;
    });


    const wasBoss = n === STAGE_COUNT;
    if (result.passed) {
      waterMyTree(false);   /* the result card says so */
      if (wasBoss) sayLine("bossDown");
      else if (correct === QUESTIONS_PER_STAGE) sayLine("stagePerfect");
      else sayLine("stagePass");
    }
    setChestOpen(false);
    setStageResult({ passed: result.passed, stars: result.stars, correct, gemsGained: result.gemsGained, n, isBoss: wasBoss });
    track("lesson_stage_end", { topic: currentTopic.title, stage: n, passed: result.passed, stars: result.stars, correct, questions: QUESTIONS_PER_STAGE, boss: wasBoss });
    if (result.passed) {
      confetti.burstCenter(wasBoss ? 160 : 100, wasBoss ? 0.55 : 0.4);
      if (wasBoss) sound.bossFanfare();
      else sound.stageClear();
      haptic(wasBoss ? [40, 60, 40, 60, 80] : [30, 50, 30]);
      if (result.stars === 3) {
        haptic([20, 30, 20, 30, 20, 30, 60]);
        setTimeout(() => confetti.burstCenter(140, 0.6), 200);
      }
    }
    if (result.passed && n === STAGE_COUNT) {
      setTimeout(() => {
        setCelebrate({
          mood: "excited",
          title: t.celebrate.sutraTitle,
          body: t.celebrate.sutraBody(lang === "ja" ? currentTopic.titleJa : currentTopic.title),
        });
      }, 900);
    }
  }

  /* Is there a topic after this one that can be opened right now? (none after
     the last topic; for a guest, none past the free topics) */
  const nextTopicIdx = currentTopic ? TOPICS.findIndex((tp) => tp.id === currentTopic.id) + 1 : TOPICS.length;
  const nextTopicOpen = nextTopicIdx < TOPICS.length && !(guest && nextTopicIdx >= GUEST_TOPICS);
  function afterStageResult(action: "next" | "retry" | "map" | "nextTopic") {
    const n = stageResult?.n ?? 1;
    setStageResult(null);
    if (action === "next" && currentTopic) startStage(n + 1);
    else if (action === "nextTopic" && currentTopic) {
      /* The topic after this one — the boss just unlocked it. */
      const i = TOPICS.findIndex((tp) => tp.id === currentTopic.id);
      const nxt = TOPICS[i + 1];
      if (nxt) openTopic(nxt.id);
      else if (currentTopicId) openStageMap(currentTopicId);
    }
    else if (action === "retry") startStage(n);
    else if (currentTopicId) openStageMap(currentTopicId);
  }

  /* ================= MATCHSTICK DOJO ================= */
  const [puzIdx, setPuzIdx] = useState(0);
  const [glyphs, setGlyphs] = useState<Glyph[]>([]);
  const [tray, setTray] = useState<boolean[]>(new Array(TRAY_SIZE).fill(false));
  const [moveCount, setMoveCount] = useState(0);
  const [selection, setSelection] = useState<Loc | null>(null);
  const [hintPair, setHintPair] = useState<{ from: Loc; to: Loc } | null>(null);
  const [puzzleStatus, setPuzzleStatus] = useState<{ text: string; color: string }>({ text: "", color: "" });
  const [boardLocked, setBoardLocked] = useState(false);
  const [puzzleElapsed, setPuzzleElapsed] = useState(0);
  const puzzleStartRef = useRef<number>(0);

  /* the Dojo puzzle to open: the one the player was on last time, else the
     first one not yet solved */
  function dojoResumeIdx() {
    try {
      const at = localStorage.getItem("sutraSprint.dojoAt");
      if (at !== null && Number.isFinite(+at)) return +at;
    } catch {}
    const first = PUZZLES.findIndex((pz) => !progress.arena.solved[pz.id]);
    return first < 0 ? 0 : first;
  }
  function loadPuzzle(i: number) {
    const idx = ((i % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
    const p = PUZZLES[idx];
    const start = p.start();
    setPuzIdx(idx);
    /* remember where the player is (not during Matchstick Sprint, which deals its own order) */
    if (!sprintRef.current) { try { localStorage.setItem("sutraSprint.dojoAt", String(idx)); } catch {} }
    setGlyphs(cloneGlyphs(start));
    setTray(new Array(TRAY_SIZE).fill(false));
    setMoveCount(0);
    setSelection(null);
    setHintPair(null);
    setPuzzleStatus({ text: "", color: "" });
    setBoardLocked(false);
    setPuzzleElapsed(0);
    puzzleStartRef.current = Date.now();
  }

  useEffect(() => {
    if (view !== "arena") return;
    if (progress.arena.solved[PUZZLES[puzIdx].id]) return;
    const id = setInterval(() => setPuzzleElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, puzIdx, progress.arena.solved[PUZZLES[puzIdx]?.id]]);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    const measure = () => setFooterH(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function getActive(loc: "board" | "tray", gi: number | null, slot: string | null, idx: number | null, g: Glyph[], tr: boolean[]) {
    return loc === "board" ? !!g[gi!].active[slot!] : !!tr[idx!];
  }

  function onSlotClick(loc: "board" | "tray", gi: number | null, slot: string | null, idx: number | null) {
    if (boardLocked) return;
    setHintPair(null);
    const here: Loc = { loc, gi, slot, idx };
    const isActive = getActive(loc, gi, slot, idx, glyphs, tray);

    if (selection === null) {
      if (isActive) setSelection(here);
      else setPuzzleStatus({ text: t.arena.tapFirst, color: "var(--ink-dim)" });
      return;
    }
    if (sameLoc(selection, here)) { setSelection(null); return; }
    if (isActive) { setSelection(here); return; }

    const nextGlyphs = cloneGlyphs(glyphs);
    const nextTray = [...tray];
    if (selection.loc === "board") nextGlyphs[selection.gi!].active[selection.slot!] = false;
    else nextTray[selection.idx!] = false;
    if (loc === "board") nextGlyphs[gi!].active[slot!] = true;
    else nextTray[idx!] = true;

    setGlyphs(nextGlyphs);
    setTray(nextTray);
    setMoveCount((m) => m + 1);
    setSelection(null);
    sound.click();
    checkSolved(nextGlyphs);
  }

  async function checkSolved(g: Glyph[]) {
    const eq = currentEquationText(g);
    if (!eq.valid) {
      setPuzzleStatus({ text: t.arena.shapeInProgress + eq.text, color: "var(--ink-dim)" });
      return;
    }
    const ok = evalEquation(eq.parts);
    if (ok) {
      setPuzzleStatus({ text: t.arena.solvedPrefix + eq.parts.join(" ") + t.arena.solvedSuffix, color: "var(--green-dk)" });
      setBoardLocked(true);
      const p = PUZZLES[puzIdx];
      const already = !!progress.arena.solved[p.id];
      /* like a lesson stage: a failed or slow save must not leave the board locked */
      const localRes = { bestMoves: Math.min(progress.arena.bestMoves[p.id] ?? Infinity, moveCount + 1) };
      let res: { bestMoves: number } = localRes;
      if (!guest) {
        const moves = moveCount + 1;
        try {
          res = await Promise.race([
            solvePuzzleAction(p.id, moves),
            new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000)),
          ]);
        } catch {
          retrySave(() => solvePuzzleAction(p.id, moves));
        }
      }
      sayLine("puzzleSolved");
      setProgress((prev) => ({
        ...prev,
        arena: {
          solved: { ...prev.arena.solved, [p.id]: true },
          bestMoves: { ...prev.arena.bestMoves, [p.id]: res.bestMoves },
        },
      }));
      const solveTime = Date.now() - puzzleStartRef.current;
      const speedy = solveTime <= 15000;
      confetti.burstFromEl(puzzleSvgRef.current as unknown as HTMLElement, speedy ? 100 : 70);
      sound.stageClear();
      if (speedy) spawnToast("⚡ Speed Solve!", puzzleSvgRef.current as unknown as HTMLElement);
      if (sprintRef.current) {
        setTimeout(sprintAdvance, 900);
        return;
      }
      if (!already) {
        setTimeout(() => {
          setCelebrate({
            mood: "excited",
            title: t.celebrate.dojoTitle,
            body: t.celebrate.dojoBody(moveCount + 1, p.par),
          });
        }, 300);
      }
    } else {
      setPuzzleStatus({ text: eq.parts.join(" ") + t.arena.notTrueYet, color: "var(--red-dk)" });
    }
  }

  function computeHintDiff(): { from: Loc; to: Loc } | null {
    const target = PUZZLES[puzIdx].hint();
    let from: Loc | null = null;
    let to: Loc | null = null;
    for (let gi = 0; gi < glyphs.length; gi++) {
      for (const slot of slotsFor(glyphs[gi])) {
        const cur = !!glyphs[gi].active[slot];
        const want = !!target[gi].active[slot];
        if (cur && !want && !from) from = { loc: "board", gi, slot, idx: null };
        if (!cur && want && !to) to = { loc: "board", gi, slot, idx: null };
      }
    }
    for (let i = 0; i < tray.length; i++) {
      if (tray[i] && !from) from = { loc: "tray", gi: null, slot: null, idx: i };
    }
    return from && to ? { from, to } : null;
  }
  /* A Dojo hint is not free: it spends one 💡 hint token from the shop, or —
     with none held — buys one for gems first, after a second tap to confirm.
     It only lights the stick to move, never where it goes. */
  const HINT_COST = SHOP_ITEMS.find((i) => i.id === "hint")?.cost ?? 60;
  const [hintConfirm, setHintConfirm] = useState(false);
  const [hintBusy, setHintBusy] = useState(false);
  async function onHint() {
    if (hintBusy) return;
    const pair = computeHintDiff();
    if (!pair) {
      setPuzzleStatus({ text: t.arena.alreadySolved, color: "var(--ink-dim)" });
      return;
    }
    const ja = lang === "ja";
    if (!guest) {
      if ((inventory?.hintTokens ?? 0) <= 0) {
        if (!hintConfirm) {
          setHintConfirm(true);
          setPuzzleStatus({
            text: ja ? `💎 ヒントは ${HINT_COST} ジェム。もう一度「ヒント」をタップすると使います。` : `💎 A hint costs ${HINT_COST} gems. Tap Hint again to buy one.`,
            color: "var(--ink-dim)",
          });
          setTimeout(() => setHintConfirm(false), 5000);
          return;
        }
        setHintConfirm(false);
        setHintBusy(true);
        try {
          const bought = await buyItemAction("hint");
          if (!bought.ok) {
            setPuzzleStatus({
              text: ja ? "💎 ジェムが足りません。バトルに勝ってジェムを集めよう！" : "💎 Not enough gems, win battles to earn more!",
              color: "var(--red, #d9534f)",
            });
            return;
          }
          if (typeof bought.balance === "number") setGemBalance(bought.balance);
          if (bought.inventory) setInventory(bought.inventory);
        } finally { setHintBusy(false); }
      }
      setHintBusy(true);
      try {
        const used = await consumeItemAction("hint");
        if (!used.ok) { setPuzzleStatus({ text: ja ? "ヒントを使えませんでした" : "Couldn't use a hint", color: "var(--ink-dim)" }); return; }
        setInventory(used.inventory ?? null);
      } finally { setHintBusy(false); }
    }
    setHintPair(pair);
    sound.click();
    setPuzzleStatus({ text: t.arena.hintText, color: "var(--ink-dim)" });
    setTimeout(() => setHintPair(null), 6000);
  }

  /* ================= NUMBER BLITZ (arcade mini-game) ================= */
  const [blitzProblem, setBlitzProblem] = useState<Problem | null>(null);
  const [blitzOptions, setBlitzOptions] = useState<number[]>([]);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzHearts, setBlitzHearts] = useState(3);
  const [blitzLevelId, setBlitzLevelId] = useState(BLITZ_DEFAULT_LEVEL);
  const [blitzPicker, setBlitzPicker] = useState(false);
  /* best per level: a Warm-up record and a Sharp record are different things */
  const [blitzBests, setBlitzBests] = useState<Record<number, number>>({});
  const blitzLevelRef = useRef(BLITZ_DEFAULT_LEVEL);
  const [blitzTimerMs, setBlitzTimerMs] = useState(blitzLevel(BLITZ_DEFAULT_LEVEL).startMs);
  /* read inside newBlitzQuestion, which runs from timers outside render */
  const blitzBoostRef = useRef(false);
  const [blitzTimerKey, setBlitzTimerKey] = useState(0);
  const [blitzFeedback, setBlitzFeedback] = useState<"ok" | "bad" | null>(null);
  const [blitzOver, setBlitzOver] = useState(false);
  const [blitzJustBeatBest, setBlitzJustBeatBest] = useState(false);
  const blitzAnsweredRef = useRef(false);
  const blitzTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blitzCardRef = useRef<HTMLDivElement | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect -- per-level bests live in
     localStorage and are shown on the home card, so they are read once after
     hydration. Reading them lazily would leave the card blank. */
  useEffect(() => {
    try {
      const next: Record<number, number> = {};
      for (const l of BLITZ_LEVELS) {
        const v = localStorage.getItem(`sutraSprint.blitzBest.${l.id}`);
        if (v) next[l.id] = Number(v) || 0;
      }
      /* One unlabelled record predates levels; it was set under the old ramp,
         which is what level 2 now reproduces, so it lands there. */
      const legacy = localStorage.getItem("sutraSprint.blitzBest");
      if (legacy && next[BLITZ_DEFAULT_LEVEL] === undefined) {
        next[BLITZ_DEFAULT_LEVEL] = Number(legacy) || 0;
      }
      setBlitzBests(next);
    } catch {}
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  function newBlitzQuestion(score: number) {
    const L = blitzLevel(blitzLevelRef.current);
    const hard = blitzHardRef.current;
    /* Only the mental topics, and each capped to the difficulty it stays
       mental at (see BLITZ_MAX_DIFF). In the hard week every question is a
       step up, and a few redraws keep the answer at 3 to 5 digits: big enough
       for the close options to share the last two digits, small enough to
       stay mental (6-digit products are skipped). */
    const rung = L.step > 0 ? Math.min(L.ladder.length - 1, Math.floor(score / L.step)) : 0;
    const draw = () => {
      const topic = BLITZ_TOPICS[ri(0, BLITZ_TOPICS.length - 1)];
      const want = hard ? harderDiff(L.ladder[rung]) : L.ladder[rung];
      return topic.gen(blitzDiff(topic.id, want));
    };
    let problem = draw();
    const fits = (a: number) => Math.abs(a) >= 100 && Math.abs(a) < 100_000;
    for (let i = 0; hard && i < 10 && !fits(problem.answer); i++) problem = draw();
    setBlitzProblem(problem);
    setBlitzOptions(shuffle([problem.answer, ...(hard ? closeDistractors(problem.answer, 3) : makeDistractors(problem.answer, 3))]));
    const boost = blitzBoostRef.current ? BLITZ_BOOST_MS : 0;
    setBlitzTimerMs(Math.max(L.minMs + boost, L.startMs + boost - score * L.decayMs));
    setBlitzTimerKey((k) => k + 1);
    blitzAnsweredRef.current = false;
  }

  /* Tapping Blitz opens the level chooser; a duel skips it, because the duel
     already fixes the level both players fight at. */
  function openBlitzPicker() {
    setBlitzPicker(true);
    /* the hard days depend on your league, which comes with the Rank board */
    if (!guest && !leaderboard) leaderboardAction().then(setLeaderboard).catch(() => {});
  }
  const blitzHard = !guest && !!leaderboard?.me?.position && blitzHardOn(leaderboard.me.league);
  const blitzHardRef = useRef(false);
  const [blitzHardRun, setBlitzHardRun] = useState(false);

  function startBlitz(levelId: number = blitzLevelRef.current) {
    blitzLevelRef.current = levelId;
    blitzHardRef.current = blitzHard;
    setBlitzHardRun(blitzHard);
    setBlitzLevelId(levelId);
    setBlitzPicker(false);
    sayLine("blitzStart");
    /* Spend a Time Boost if one is held: the whole run gets a longer clock.
       Consumed server-side first, so a failed spend means no boost. */
    if ((inventory?.timeBoosts ?? 0) > 0) {
      consumeItemAction("timeBoost")
        .then((res) => {
          if (res.ok) {
            setInventory(res.inventory ?? null);
            blitzBoostRef.current = true;
            spawnToast(`⏱️ +${BLITZ_BOOST_MS / 1000}s`, null);
          }
        })
        .catch(() => {});
    } else {
      blitzBoostRef.current = false;
    }
    setBlitzScore(0);
    setBlitzHearts(3);
    setBlitzOver(false);
    setBlitzJustBeatBest(false);
    setBlitzFeedback(null);
    setView("blitz");
    newBlitzQuestion(0);
  }

  /* ---------- Number Match ----------
     A round is entirely client-side, so it works as a guest and offline —
     the two places the rest of the game cannot go. */
  const [matchTiles, setMatchTiles] = useState<MatchTile[]>([]);
  const [matchPicked, setMatchPicked] = useState<MatchTile[]>([]);
  const [matchDone, setMatchDone] = useState<string[]>([]);
  const [matchWrong, setMatchWrong] = useState<string[]>([]);
  const [matchMistakes, setMatchMistakes] = useState(0);
  const [matchStart, setMatchStart] = useState(0);
  const [matchResult, setMatchResult] = useState<{ secs: number; score: number; best: boolean } | null>(null);
  const [matchBest, setMatchBest] = useState(0);

  /* Game of the Day: the same board for everyone until midnight, so a score
     is worth telling someone. Only the fixed-board games qualify — the
     streak games have no shared thing to compare. */
  const [dailyGameDone, setDailyGameDone] = useState<number | null>(null);
  const isDailyRef = useRef(false);

  function readDailyGame() {
    try {
      const v = localStorage.getItem(dailyGameKey(todayKey()));
      setDailyGameDone(v === null ? null : Number(v));
    } catch {}
  }

  function recordDailyGame(value: number) {
    if (!isDailyRef.current) return;
    isDailyRef.current = false;
    try {
      const key = dailyGameKey(todayKey());
      const prev = localStorage.getItem(key);
      /* Match scores high, Memory scores low — the caller passes whichever
         direction is better, having already compared. */
      if (prev === null) localStorage.setItem(key, String(value));
      setDailyGameDone(prev === null ? value : Number(prev));
    } catch {}
  }

  function startDailyGame() {
    const key = todayKey();
    isDailyRef.current = true;
    if (dailyGameId(key) === "memory") startMemory(dailySeed(key));
    else startMatch(dailySeed(key));
  }

  function startMatch(seed?: number) {
    /* Read the best here rather than in a mount effect: it is only ever
       needed once the game opens, and an event handler is the honest place
       to touch localStorage. */
    try {
      setMatchBest(Number(localStorage.getItem("sutraSprint.matchBest") || 0));
    } catch {}
    const round = seed === undefined
      ? buildMatchRound(6, "easy")
      : withSeededRandom(seededRandom(seed), () => buildMatchRound(6, "easy"));
    setMatchTiles(round.tiles);
    setMatchPicked([]);
    setMatchDone([]);
    setMatchWrong([]);
    setMatchMistakes(0);
    setMatchResult(null);
    setMatchStart(Date.now());
    setView("match");
  }

  function onMatchTap(tile: MatchTile) {
    if (matchResult || matchDone.includes(tile.id) || matchWrong.length) return;
    if (matchPicked.some((t) => t.id === tile.id)) {
      setMatchPicked([]);                       /* tapping it again lets go */
      return;
    }
    const picked = [...matchPicked, tile];
    if (picked.length < 2) {
      setMatchPicked(picked);
      sound.click();
      return;
    }
    const [a, b] = picked;
    if (isPair(a, b)) {
      const done = [...matchDone, a.id, b.id];
      setMatchDone(done);
      setMatchPicked([]);
      sound.correct();
      haptic(18);
      if (done.length === matchTiles.length) {
        const secs = Math.round((Date.now() - matchStart) / 1000);
        const score = matchScore(matchTiles.length / 2, secs, matchMistakes);
        const best = score > matchBest;
        if (best) {
          setMatchBest(score);
          try {
            localStorage.setItem("sutraSprint.matchBest", String(score));
          } catch {}
        }
        setMatchResult({ secs, score, best });
        recordDailyGame(score);
        confetti.burstCenter(140, 0.5);
        sound.levelUp();
      }
    } else {
      /* Show the wrong pairing for a beat rather than snapping it away —
         seeing what you got wrong is the only way to learn from it. */
      setMatchWrong([a.id, b.id]);
      setMatchMistakes((m) => m + 1);
      sound.wrong();
      haptic(30);
      setTimeout(() => {
        setMatchWrong([]);
        setMatchPicked([]);
      }, 620);
    }
  }

  /* The Games tab is a shelf, not one game: adding another is a row here
     plus its view. Bests are read when the tab opens so a fresh run shows up
     without a reload. */
  const [gameBests, setGameBests] = useState<Record<string, number>>({});
  /* games already played before unlocks existed stay open */
  useEffect(() => { seedPlayed(Object.keys(gameBests).filter((k) => (gameBests[k] ?? 0) > 0)); }, [gameBests]);
  function openGames() {
    fromTrainRef.current = false;
    try {
      setGameBests({
        match: Number(localStorage.getItem("sutraSprint.matchBest") || 0),
        memory: Number(localStorage.getItem("sutraSprint.memBest") || 0),
        sprint: Number(localStorage.getItem("sutraSprint.sprintBest") || 0),
        pop: Number(localStorage.getItem("sutraSprint.popBest") || 0),
        runner: Number(localStorage.getItem("sutraSprint.runnerBest") || 0),
        race: Number(localStorage.getItem("sutraSprint.raceBest") || 0),
        sushi: Number(localStorage.getItem("sutraSprint.sushiBest") || 0),
        castle: Number(localStorage.getItem("sutraSprint.castleBest") || 0),
        konbini: Number(localStorage.getItem("sutraSprint.konbiniBest") || 0),
        crossword: Number(localStorage.getItem("sutraSprint.crossBest") || 0),
        crossmath: Number(localStorage.getItem("sutraSprint.crossMathBest") || 0),
        slide: Number(localStorage.getItem("sutraSprint.slideSolved") || 0),
        rhythm: Number(localStorage.getItem("sutraSprint.rhythmBest") || 0),
        ninja: Number(localStorage.getItem("sutraSprint.ninjaBest") || 0),
        space: Number(localStorage.getItem("sutraSprint.spaceBest") || 0),
        river: Number(localStorage.getItem("sutraSprint.riverBest") || 0),
        ...Object.fromEntries(QUICK_GAMES.map((g) => [g.id, Number(localStorage.getItem(`sutraSprint.quick.${g.id}`) || 0)])),
      });
    } catch {}
    readDailyGame();
    gameFromHomeRef.current = false;
    setView("games");
  }
  /* Tapping a shelf card is a free play, never the day's board. */
  const shelf = (fn: () => void, id?: string) => () => {
    isDailyRef.current = false;
    if (id && guest && !GUEST_GAMES.has(id)) { setLockOpen("game"); track("locked_tap", { game: id }); return; }
    /* games open step by step — a locked one says how far there is to go */
    if (id && !isUnlocked(id)) { window.dispatchEvent(new CustomEvent("vedank:locked", { detail: { game: id } })); track("locked_tap", { game: id, detail: "progress" }); return; }
    /* the first few times, a short demo plays first (Ninja Slice has its own) */
    if (id && demoDue(id)) { markDemoSeen(id); setGameDemo({ id, go: fn }); track("demo_view", { game: id }); return; }
    if (id) track("game_open", { game: id });
    if (id) nudgeBest(id);
    fn();
  };
  /* "your best is 42, can you beat it?": a short note as a game opens, for
     games the player already has a record in */
  const [bestNudge, setBestNudge] = useState<{ id: string; best: number } | null>(null);
  function nudgeBest(id: string) {
    const best = id === "slide" ? 0 : gameBests[id] ?? 0;      /* a count of puzzles, not a score to beat */
    if (best > 0) setBestNudge({ id, best });
  }
  useEffect(() => {
    if (!bestNudge) return;
    const t0 = setTimeout(() => setBestNudge(null), 3200);
    return () => clearTimeout(t0);
  }, [bestNudge]);
  const bestText = (id: string, n: number) => id === "sushi" ? `¥${n.toLocaleString("en-US")}` : id === "race" || id === "crossmath" ? `Lv.${n}` : String(n);
  /* the Play tab's filter chips; a card with any of its kinds matching stays */
  const [gameFilter, setGameFilter] = useState<GameFilter>("all");
  const gf = (kinds: string) => gameFilter === "all" || kinds.split(" ").includes(gameFilter);
  const [gameDemo, setGameDemo] = useState<{ id: string; go: () => void; replay?: boolean } | null>(null);
  /* launch any game by id — for the unlock / "try this next" buttons */
  function launchGame(id: string) {
    const g = GAMES.find((x) => x.id === id);
    if (g) { g.start(); return; }
    if (id === "ttt") { openTtt(); return; }
    playGame(id as HomeGameId);
  }
  /* a new unlock or card re-draws the lock badges and the menu count */
  const [, setRewardTick] = useState(0);
  useEffect(() => {
    const on = () => setRewardTick((n) => n + 1);
    ["vedank:unlock", "vedank:card", "vedank:giftclaimed"].forEach((n) => window.addEventListener(n, on));
    return () => ["vedank:unlock", "vedank:card", "vedank:giftclaimed"].forEach((n) => window.removeEventListener(n, on));
  }, []);
  /* invite friends: opened from the menu, Home, or a results screen (event) */
  const [invite, setInvite] = useState<{ extra?: string } | null>(null);
  /* which group of the account menu is open */
  const [menuGroup, setMenuGroup] = useState<"settings" | "watch" | "rewards" | null>(null);
  useEffect(() => {
    const on = (e: Event) => { setInvite({ extra: (e as CustomEvent<{ extra?: string }>).detail?.extra }); track("invite_open"); };
    window.addEventListener("vedank:invite", on);
    return () => window.removeEventListener("vedank:invite", on);
  }, []);
  const gameLocked = (id: string) => guest && !GUEST_GAMES.has(id);
  /* The Home tab's way into a game. Guest gating is the shelf's. */
  const gameFromHomeRef = useRef(false);
  function playGame(id: HomeGameId) {
    const open: Record<HomeGameId, () => void> = {
      runner: () => setView("runner"), race: () => setView("race"),
      sushi: () => setView("sushi"), castle: () => setView("castle"),
      konbini: () => setView("konbini"), crossword: () => setView("crossword"),
      rhythm: () => setView("rhythm"), ninja: () => setView("ninja"),
      space: () => setView("space"), river: () => setView("river"),
      pop: startPop, ttt: openTtt,
    };
    gameFromHomeRef.current = true;
    shelf(open[id], id === "ttt" ? undefined : id)();
  }
  const GAMES = [
    {
      id: "konbini", icon: "🏪", tint: "var(--green-dk)",
      name: "Konbini Cashier", nameJa: "コンビニのレジ",
      blurb: "Give every customer the right change, fast.",
      blurbJa: "お客さんにおつりをわたそう。",
      best: gameBests.konbini ?? 0, start: shelf(() => setView("konbini"), "konbini"),
    },
    {
      id: "crossword", icon: "🧩", tint: "var(--violet)",
      name: "Number Crossword", nameJa: "数字クロスワード",
      blurb: "Fill the blanks so every row and column adds up.",
      blurbJa: "たて・よこの合計があうようにマスをうめよう。",
      best: gameBests.crossword ?? 0, start: shelf(() => setView("crossword"), "crossword"),
    },
    {
      id: "memory", icon: "🎴", tint: "var(--sun1)",
      name: "Memory Pairs", nameJa: "神経衰弱",
      blurb: "Same pairs, face down. Fewest turns wins.",
      blurbJa: "ふせたカードでペア探し。少ない回数でクリア。",
      best: gameBests.memory ?? 0, start: shelf(() => startMemory(), "memory"),
    },
    /* (Matchstick Puzzles left the shelf too: they live in the 道場 tab) */
    /* (Matchstick Sprint left the shelf: two matchstick games was one too
       many. The mode itself still exists for old links.) */
    ...QUICK_GAMES.map((g) => ({
      id: g.id, icon: g.icon, tint: g.tint,
      name: g.name, nameJa: g.nameJa, blurb: g.blurb, blurbJa: g.blurbJa,
      best: gameBests[g.id] ?? 0, start: shelf(() => startQuick(g.id), g.id),
    })),
    {
      id: "match", icon: "🃏", tint: "var(--sky2)",
      name: "Number Match", nameJa: "ナンバーマッチ",
      blurb: "Pair each sum with its answer.", blurbJa: "式と答えをペアにしよう。",
      best: gameBests.match ?? 0, start: shelf(() => startMatch(), "match"),
    },
    {
      id: "pop", icon: "🎈", tint: "var(--sky2)",
      name: "Number Pop", nameJa: "かずの風船ポップ",
      blurb: "Balloons float up with numbers. Pop the one that equals the sum!",
      blurbJa: "数をつけた風船がうかんでくる。答えの風船をポップ！",
      best: gameBests.pop ?? 0, start: shelf(startPop, "pop"),
    },
  ];

  /* ---------- Number Pop ----------
     A round is: balloons hidden → up for popUpMs → popped, popped-wrong, or
     they float off (a miss). Three lives. Timers live in a ref so a fast tap cannot be
     followed by a stale "they ducked". */
  const [popRound, setPopRound] = useState<PopRound | null>(null);
  const [popPhase, setPopPhase] = useState<"hidden" | "up" | "hit" | "miss">("hidden");
  const [popHit, setPopHit] = useState<number | null>(null);
  const [popScore, setPopScore] = useState(0);
  const [popCombo, setPopCombo] = useState(0);
  const [popStreak, setPopStreak] = useState(0);
  const [popLives, setPopLives] = useState(3);
  const [popBest, setPopBest] = useState(0);
  const [popOver, setPopOver] = useState<{ score: number; best: boolean } | null>(null);
  const popTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popLivesRef = useRef(3);

  function popClear() { if (popTimer.current) { clearTimeout(popTimer.current); popTimer.current = null; } }
  /* the game opens on its three speeds; tapping one starts it */
  const [popSpeed, setPopSpeed] = useState<Speed>(1);
  const popAt = useRef<Speed>(1);
  const [popReady, setPopReady] = useState(false);
  function startPop() {
    popClear();
    popAt.current = readSpeed("pop"); setPopSpeed(popAt.current);
    setPopScore(0); setPopCombo(0); setPopStreak(0); setPopLives(3);
    setPopOver(null); setPopRound(null); setPopPhase("hidden");
    setPopReady(true); setView("pop");
  }
  function playPop(sp: Speed) {
    popAt.current = sp; setPopSpeed(sp); setPopReady(false);
    try { localStorage.setItem("sutraSprint.speed.pop", String(sp)); } catch {}
    try { setPopBest(Number(localStorage.getItem(bestKeyAt("sutraSprint.popBest", sp)) || 0)); } catch {}
    popClear();
    setPopScore(0); setPopCombo(0); setPopStreak(0); setPopLives(3); popLivesRef.current = 3;
    setPopOver(null); setPopHit(null);
    setPopRound(null); setPopPhase("hidden");
    setView("pop");
    popNext(0, 380);
  }
  function popNext(streak: number, delay: number) {
    popClear();
    popTimer.current = setTimeout(() => {
      setPopRound(buildPopRound(streak)); setPopHit(null); setPopPhase("up");
      popTimer.current = setTimeout(() => popMiss(streak, null), popUpMs(streak) / SPEEDS[popAt.current].rate);
    }, delay);
  }
  function popMiss(streak: number, hole: number | null) {
    popClear();
    setPopPhase("miss"); setPopHit(hole); setPopCombo(0);
    sound.wrong(); haptic(34);
    const lives = popLivesRef.current - 1;
    popLivesRef.current = lives; setPopLives(lives);
    if (lives <= 0) { popTimer.current = setTimeout(() => popEnd(), 650); return; }
    popNext(streak, 750);
  }
  function popWhack(hole: number) {
    if (!popRound || popPhase !== "up" || popRound.holes[hole] === null) return;
    if (popRound.holes[hole] !== popRound.answer) { popMiss(popStreak, hole); return; }
    popClear();
    const combo = popCombo + 1, streak = popStreak + 1;
    setPopPhase("hit"); setPopHit(hole); setPopCombo(combo); setPopStreak(streak);
    setPopScore((sc) => sc + popPoints(combo));
    sound.correct(); haptic(14);
    if (combo % 5 === 0) confetti.burstCenter(40, 0.4);
    popNext(streak, 420);
  }
  function popEnd() {
    popClear();
    setPopScore((sc) => {
      const best = sc > popBest;
      if (best) { setPopBest(sc); try { localStorage.setItem(bestKeyAt("sutraSprint.popBest", popAt.current), String(sc)); } catch {} }
      setPopOver({ score: sc, best });
      return sc;
    });
  }
  /* Leaving the view mid-round must not leave a balloon timer running. */
  useEffect(() => { if (view !== "pop") popClear(); }, [view]);

  /* ---------- Memory ----------
     The same round as Number Match, face down. Pairing is identical; what
     changes is that you have to remember where things were. */
  const [memTiles, setMemTiles] = useState<MatchTile[]>([]);
  const [memUp, setMemUp] = useState<string[]>([]);
  const [memDone, setMemDone] = useState<string[]>([]);
  const [memTurns, setMemTurns] = useState(0);
  const [memBest, setMemBest] = useState(0);
  const [memOver, setMemOver] = useState<{ turns: number; best: boolean } | null>(null);
  const memBusy = useRef(false);

  function startMemory(seed?: number) {
    try { setMemBest(Number(localStorage.getItem("sutraSprint.memBest") || 0)); } catch {}
    setMemTiles(
      (seed === undefined
        ? buildMatchRound(6, "easy")
        : withSeededRandom(seededRandom(seed), () => buildMatchRound(6, "easy"))
      ).tiles
    );
    setMemUp([]); setMemDone([]); setMemTurns(0); setMemOver(null);
    memBusy.current = false;
    setView("memory");
  }

  function onMemTap(tile: MatchTile) {
    if (memBusy.current || memOver) return;
    if (memDone.includes(tile.id) || memUp.includes(tile.id)) return;
    const up = [...memUp, tile.id];
    if (up.length < 2) { setMemUp(up); sound.click(); return; }
    setMemUp(up);
    setMemTurns((t) => t + 1);
    const [a, b] = up.map((id) => memTiles.find((t) => t.id === id)!);
    if (isPair(a, b)) {
      const done = [...memDone, a.id, b.id];
      sound.correct(); haptic(16);
      setMemDone(done); setMemUp([]);
      if (done.length === memTiles.length) {
        const turns = memTurns + 1;
        const best = memBest === 0 || turns < memBest;   /* fewer turns is better */
        if (best) {
          setMemBest(turns);
          try { localStorage.setItem("sutraSprint.memBest", String(turns)); } catch {}
        }
        setMemOver({ turns, best });
        recordDailyGame(turns);
        confetti.burstCenter(140, 0.5); sound.levelUp();
      }
    } else {
      /* Long enough to commit them to memory — that is the whole game. */
      memBusy.current = true;
      sound.wrong();
      setTimeout(() => { setMemUp([]); memBusy.current = false; }, 900);
    }
  }

  /* ---------- Math Tic-Tac-Toe ----------
     Three ways to play one board: pass the phone, the CPU, or a friend over
     a room. Level 1 is plain tic-tac-toe; from level 2 a sum guards each
     square. The board logic is pure (ttt.ts); online, the server owns it. */
  /* "Learn with a teacher" sheet — which link opened it travels with the enquiry. */
  const [classesFrom, setClassesFrom] = useState<string | null>(null);
  useEffect(() => {
    if (!classesFrom) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setClassesFrom(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [classesFrom]);
  const [tttMode, setTttMode] = useState<null | "local" | "cpu" | "online">(null);
  const [tttLevel, setTttLevel] = useState<TTTLevel>(1);
  const [ttt, setTtt] = useState<TTTState | null>(null);
  const [tttSel, setTttSel] = useState<number | null>(null);
  const [tttScore, setTttScore] = useState({ X: 0, O: 0, draw: 0 });
  const [tttRoom, setTttRoom] = useState<RoomView | null>(null);
  /* Online replies can arrive out of order (a poll sent before your move can
     land after it), so the newest board wins: anything older than what is
     on screen is dropped. The server's clock offset is kept so both phones
     count the turn down to the same moment. */
  const tttRevRef = useRef(0);
  const [tttSkew, setTttSkew] = useState(0);
  function applyRoom(r: RoomView, force = false) {
    if (!force && r.code === tttRoom?.code && r.rev < tttRevRef.current) return false;
    tttRevRef.current = r.rev;
    const skew = r.now - Date.now();
    setTttSkew((s) => (Math.abs(skew - s) > 400 ? skew : s));   /* ignore network jitter */
    setTttRoom(r); setTtt(r.state);
    return true;
  }
  const [tttJoinCode, setTttJoinCode] = useState("");
  const [tttNote, setTttNote] = useState<string | null>(null);
  const [tttBusy, setTttBusy] = useState(false);
  const tttStarterRef = useRef<Mark>("X");

  function openTtt() { setTttMode(null); setTtt(null); setTttRoom(null); setTttNote(null); setTttSel(null); setView("ttt"); }
  function startTttLocal(mode: "local" | "cpu") {
    setTttMode(mode); setTttRoom(null); setTttSel(null); setTttNote(null);
    tttStarterRef.current = "X";
    setTtt(tttNewGame("X", tttLevel));
  }
  async function startTttOnline() {
    if (guestLocked("ttt-online")) return;
    setTttBusy(true);
    try {
      const room = await tttCreateAction(tttLevel);
      applyRoom(room, true); setTttMode("online"); setTttNote(null);
    } catch { setTttNote(lang === "ja" ? "部屋を作れませんでした" : "Could not make a room"); }
    setTttBusy(false);
  }
  async function joinTttOnline(code: string) {
    if (guestLocked("ttt-online")) return;
    setTttBusy(true);
    const res = await tttJoinAction(code);
    setTttBusy(false);
    if ("error" in res) { setTttNote(res.error); return; }
    applyRoom(res, true); setTttMode("online"); setTttNote(null); setTttSel(null); setView("ttt");
  }
  async function challengeFriendTtt(friendId: string) {
    setTttBusy(true);
    const res = await tttChallengeFriendAction(friendId, tttLevel);
    setTttBusy(false);
    if ("error" in res) { setFriendNote(res.error); return; }
    applyRoom(res, true); setTttMode("online"); setTttNote(null); setTttSel(null);
    setFriendsOpen(false); setView("ttt");
    spawnToast(lang === "ja" ? "挑戦状を送りました！" : "Challenge sent!", null);
  }
  const tttMe: Mark = tttMode === "online" ? (tttRoom?.you ?? "X") : tttMode === "cpu" ? "X" : (ttt?.turn ?? "X");
  const tttMyTurn = !!ttt && !ttt.winner && (tttMode === "local" || ttt.turn === tttMe) && (tttMode !== "online" || !!tttRoom?.guestName);

  function tttTap(i: number) {
    if (!ttt || !tttMyTurn || ttt.cells[i].owner || tttBusy) return;
    if (ttt.level === 1) { void tttCommit(i, 0); return; }
    setTttSel(i); sound.click();
  }
  async function tttCommit(i: number, chosen: number) {
    if (!ttt) return;
    setTttSel(null);
    if (tttMode === "online" && tttRoom) {
      setTttBusy(true);
      const res = await tttMoveAction(tttRoom.code, i, chosen);
      setTttBusy(false);
      if ("error" in res) {
        setTttNote(res.error);
        /* refused (turn passed, square taken): show the real board now */
        tttRoomAction(tttRoom.code).then((r) => { if (r) applyRoom(r); }).catch(() => {});
        return;
      }
      const was = ttt; applyRoom(res);
      if (res.state.cells[i].owner) { sound.correct(); haptic(14); } else if (was.level > 1) sound.wrong();
      return;
    }
    const next = tttPlay(ttt, i, chosen);
    if (next.cells[i].owner) { sound.correct(); haptic(14); } else sound.wrong();
    setTtt(next);
    if (next.winner) tttSettle(next);
  }
  function tttSettle(st: TTTState) {
    const k = st.winner === "draw" ? "draw" : (st.winner as Mark);
    setTttScore((sc) => ({ ...sc, [k]: sc[k] + 1 }));
    if (st.winner !== "draw" && (tttMode === "local" || st.winner === "X")) { confetti.burstCenter(120, 0.5); sound.levelUp(); }
  }
  /* The side on turn ran out of time. Locally we pass the turn here; online
     the server settles it on the next poll, so the clock is display-only. */
  function tttTimeUp() {
    if (!ttt || ttt.winner || tttMode === "online") return;
    setTttSel(null); sound.wrong(); haptic(20);
    setTtt(tttPass(ttt));
  }
  function tttRematch() {
    if (tttMode === "online" && tttRoom) {
      tttRematchAction(tttRoom.code).then((res) => { if (!("error" in res)) applyRoom(res); });
      return;
    }
    tttStarterRef.current = tttStarterRef.current === "X" ? "O" : "X";
    setTtt(tttNewGame(tttStarterRef.current, tttLevel)); setTttSel(null);
  }
  /* The CPU plays O, a beat after you, and always answers its own sums. */
  useEffect(() => {
    if (view !== "ttt" || tttMode !== "cpu" || !ttt || ttt.winner || ttt.turn !== "O") return;
    const id = setTimeout(() => {
      const i = tttCpu(ttt.cells, "O", ttt.level === 1);
      if (i < 0) return;
      const next = tttPlay(ttt, i, ttt.cells[i].answer);
      setTtt(next); sound.click();
      if (next.winner) tttSettle(next);
    }, 650);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ttt, tttMode, view]);
  /* Online: poll the room while it is on screen. Tic-tac-toe does not need
     a socket; a move every few seconds is the whole traffic. */
  /* Slower in the waiting room and after the game (see useRoomPoll). */
  useRoomPoll(view === "ttt" && tttMode === "online" ? tttRoom?.code : null, async (alive) => {
    const r = await tttRoomAction(tttRoom!.code);
    if (alive() && r) applyRoom(r);
    return r ? r.rev : null;
  }, () => (!tttRoom?.guestName ? 2000 : ttt?.winner ? 2500 : 1000),
  () => !tttRoom?.guestName || !!ttt?.winner);
  async function shareTttRoom() {
    if (!tttRoom) return;
    const url = `${SITE_URL}/?ttt=${tttRoom.code}`;
    try { if (navigator.share) { await navigator.share({ title: "VedAnk Sprint", text: lang === "ja" ? "○×で対決しよう！" : "Tic-tac-toe me!", url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); spawnToast(lang === "ja" ? "リンクをコピーしました" : "Link copied", null); } catch {}
  }

  /* ---------- quick games (one view, many generators) ---------- */
  const [quickRound, setQuickRound] = useState<QuickRound | null>(null);
  const [quickPick, setQuickPick] = useState<number | null>(null);
  const [quickStreak, setQuickStreak] = useState(0);
  const [quickBest, setQuickBest] = useState(0);
  const [quickOver, setQuickOver] = useState<{ streak: number; best: boolean } | null>(null);
  const quickBestKey = (id: string) => `sutraSprint.quick.${id}`;

  function startQuick(id: string) {
    const g = quickGame(id);
    if (!g) return;
    try { setQuickBest(Number(localStorage.getItem(quickBestKey(id)) || 0)); } catch {}
    setQuickId(id); setQuickStreak(0); setQuickPick(null); setQuickOver(null);
    setQuickRound(g.next(0, lang));
    setView("quick");
  }

  function onQuickPick(i: number) {
    const g = quickGame(quickId);
    if (!g || !quickRound || quickPick !== null || quickOver) return;
    setQuickPick(i);
    if (i === quickRound.answer) {
      const streak = quickStreak + 1;
      setQuickStreak(streak); sound.correct(); haptic(14);
      /* Long enough to read the trick under the answer — that is the lesson. */
      setTimeout(() => { setQuickPick(null); setQuickRound(g.next(streak, lang)); }, 1100);
    } else {
      sound.wrong(); haptic(34);
      const best = quickStreak > quickBest;
      if (best) {
        setQuickBest(quickStreak);
        try { localStorage.setItem(quickBestKey(quickId), String(quickStreak)); } catch {}
      }
      setTimeout(() => setQuickOver({ streak: quickStreak, best }), 1500);
    }
  }

  /* ---------- Matchstick Sprint ----------
     The dojo's puzzles, three in a row against a clock. Rides on the arena
     view: sprintRef says "we are sprinting", checkSolved consults it. */
  const sprintRef = useRef<{ order: number[]; at: number; started: number } | null>(null);
  const [sprintOver, setSprintOver] = useState<{ secs: number; best: boolean } | null>(null);

  /* the section the player is in, by its real name — each visit's row in
     the sheet lists these in order with the time spent and the score on each */
  const sectionName = (() => {
    const EN = UI.en.headerTitles;
    const topic = currentTopic ? currentTopic.title : "";
    switch (view) {
      case "home": return "Home · Lessons";
      case "topic": return `Lesson · ${topic} · Intro`;
      case "stagemap": return `Lesson · ${topic} · Stage map`;
      case "practice": return `Lesson · ${topic} · ${curStage.n === STAGE_COUNT ? "Boss stage" : `Stage ${curStage.n}`}`;
      case "arena": return `Matchsticks · Puzzle ${puzIdx + 1}`;
      case "quick": return `Game · ${quickGame(quickId)?.name ?? "Quick game"}`;
      case "games": return "Games list";
      default: return GAME_VIEWS.includes(view) ? `Game · ${EN[view]}` : EN[view];
    }
  })();
  useEffect(() => { trackScreen(sectionName); }, [sectionName]);

  /* activity: the end of each small game, once, when its result appears */
  useEffect(() => { if (matchResult) track("game_end", { game: "match", score: matchResult.score, secs: matchResult.secs, new_best: matchResult.best }); }, [matchResult]);
  useEffect(() => { if (popOver) track("game_end", { game: "pop", score: popOver.score, new_best: popOver.best }); }, [popOver]);
  useEffect(() => { if (memOver) track("game_end", { game: "memory", score: memOver.turns, new_best: memOver.best, unit: "turns" }); }, [memOver]);
  useEffect(() => { if (quickOver) track("game_end", { game: quickId ?? "quick", score: quickOver.streak, new_best: quickOver.best }); }, [quickOver]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sprintOver) track("game_end", { game: "sprint", score: sprintOver.secs, new_best: sprintOver.best, unit: "secs" }); }, [sprintOver]);
  const [sprintBest, setSprintBest] = useState(0);
  const [sprintAt, setSprintAt] = useState(0);

  function startSprint() {
    try { setSprintBest(Number(localStorage.getItem("sutraSprint.sprintBest") || 0)); } catch {}
    const order = shuffle(PUZZLES.map((_, i) => i)).slice(0, SPRINT_LEN);
    sprintRef.current = { order, at: 0, started: Date.now() };
    setSprintAt(0); setSprintOver(null);
    loadPuzzle(order[0]);
    setView("arena");
  }

  function sprintAdvance() {
    const sp = sprintRef.current;
    if (!sp) return;
    sp.at += 1;
    if (sp.at >= sp.order.length) {
      const secs = Math.round((Date.now() - sp.started) / 1000);
      const best = sprintBest === 0 || secs < sprintBest;
      if (best) {
        setSprintBest(secs);
        try { localStorage.setItem("sutraSprint.sprintBest", String(secs)); } catch {}
      }
      sprintRef.current = null;
      setSprintOver({ secs, best });
      confetti.burstCenter(140, 0.5); sound.levelUp();
      return;
    }
    setSprintAt(sp.at);
    loadPuzzle(sp.order[sp.at]);
  }

  function endBlitz(finalScore: number) {
    const lvl = blitzLevelRef.current;
    if (finalScore >= 10 && friends.length > 0) sayLine("blitzGood");
    blitzBoostRef.current = false;
    /* A run started from a duel settles it — once, server-side. */
    if (activeDuelId) {
      const duel = duels.find((d) => d.id === activeDuelId);
      const id = activeDuelId;
      setActiveDuelId(null);
      answerChallengeAction(id, finalScore)
        .then((res) => {
          if (res.ok) {
            setDuelResult({ won: !!res.won, opponent: duel?.opponentName ?? "" });
            sayLine(res.won ? "duelWon" : "duelLost");
            if (res.won) confetti.burstCenter(140, 0.5);
          }
          refreshFriends();
        })
        .catch(() => {});
    }
    setBlitzOver(true);
    /* A rematch was queued before this run: send the score straight back to
       whoever was being answered, rather than making them find the name again. */
    const rm = rematchRef.current;
    if (rm) {
      rematchRef.current = null;
      challengeAction(rm.id, finalScore, lvl)
        .then((r) => {
          if (r.ok) {
            spawnToast(
              lang === "ja" ? `${rm.name} さんに送りました！` : `Sent to ${rm.name}!`,
              null
            );
            refreshFriends();
          }
        })
        .catch(() => {});
    }
    if (finalScore > (blitzBests[lvl] ?? 0)) {
      setBlitzBests((b) => ({ ...b, [lvl]: finalScore }));
      setBlitzJustBeatBest(true);
      try {
        localStorage.setItem(`sutraSprint.blitzBest.${lvl}`, String(finalScore));
      } catch {}
    }
    sound.stageClear();
    haptic([30, 50, 30, 50, 80]);
  }

  function blitzResolve(ok: boolean) {
    if (blitzAnsweredRef.current) return;
    blitzAnsweredRef.current = true;
    if (blitzTimeoutRef.current) {
      clearTimeout(blitzTimeoutRef.current);
      blitzTimeoutRef.current = null;
    }
    setBlitzFeedback(ok ? "ok" : "bad");
    if (ok) {
      const nextScore = blitzScore + 1;
      setBlitzScore(nextScore);
      confetti.burstFromEl(blitzCardRef.current, 14);
      sound.correct();
      haptic(15);
      setTimeout(() => {
        setBlitzFeedback(null);
        newBlitzQuestion(nextScore);
      }, 450);
    } else {
      sound.wrong();
      haptic([25, 45, 25]);
      const nextHearts = blitzHearts - 1;
      setBlitzHearts(Math.max(0, nextHearts));
      setTimeout(() => {
        setBlitzFeedback(null);
        if (nextHearts <= 0) endBlitz(blitzScore);
        else newBlitzQuestion(blitzScore);
      }, 450);
    }
  }

  function onBlitzSelect(v: number) {
    if (!blitzProblem || blitzAnsweredRef.current) return;
    sound.click();
    blitzResolve(v === blitzProblem.answer);
  }

  useEffect(() => {
    if (view !== "blitz" || !blitzProblem || blitzOver) return;
    blitzTimeoutRef.current = setTimeout(() => blitzResolve(false), blitzTimerMs);
    return () => {
      if (blitzTimeoutRef.current) clearTimeout(blitzTimeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blitzProblem, view]);

  /* ================= RENDER ================= */
  /* An invite link lands on /?race=<id>. Enter it once, then strip the query
     so a reload does not try to re-enter a race already taken. */
  const raceHandledRef = useRef(false);
  useEffect(() => {
    if (raceHandledRef.current) return;
    let raceId: string | null = null;
    try {
      raceId = new URLSearchParams(window.location.search).get("race");
    } catch {}
    /* ?pr=CODE — a friend's party room */
    let prCode: string | null = null;
    try { prCode = new URLSearchParams(window.location.search).get("pr"); } catch {}
    if (prCode) {
      raceHandledRef.current = true;
      window.history.replaceState({}, "", window.location.pathname);
      if (guest) { setLockOpen("race-online"); return; }
      setPartyJoinCode(prCode); setView("party");
      return;
    }
    /* ?rr=CODE — a friend's online Math Race room */
    let rrCode: string | null = null;
    try { rrCode = new URLSearchParams(window.location.search).get("rr"); } catch {}
    if (rrCode) {
      raceHandledRef.current = true;
      window.history.replaceState({}, "", window.location.pathname);
      if (guest) { setLockOpen("race-online"); return; }
      setRaceJoinCode(rrCode); setView("race");
      return;
    }
    /* ?class=joined — back from a class join link (/c/CODE): show the class */
    let classFlag: string | null = null;
    try { classFlag = new URLSearchParams(window.location.search).get("class"); } catch {}
    if (classFlag && !guest) {
      raceHandledRef.current = true;
      window.history.replaceState({}, "", window.location.pathname);
      track("join_class", { method: "link" });
      setClassOpen(true); setClassNote(null); void refreshClasses();
      return;
    }
    let tttCode: string | null = null;
    try { tttCode = new URLSearchParams(window.location.search).get("ttt"); } catch {}
    if (tttCode) {
      raceHandledRef.current = true;
      window.history.replaceState({}, "", window.location.pathname);
      if (guest) { setLockOpen("ttt-online"); return; }
      void joinTttOnline(tttCode);
      return;
    }
    if (!raceId) return;
    raceHandledRef.current = true;
    window.history.replaceState({}, "", window.location.pathname);
    (async () => {
      const rows = (await competitionsAction()).rows;
      setComps(rows);
      const c = rows.find((r) => r.id === raceId);
      if (!c) return;
      if (c.myScore !== null || c.status !== "live") {
        setFriendsOpen(true);
        return;
      }
      beginCompetition(c);
    })();
  }, []);

  /* 🔗 /?go=<page>: where a notification lands (lib/game/destinations.ts).
     Guests and locked games get the same notes as a tap on that card. */
  async function goTo(id: string) {
    setMenuOpen(false); setTreeOpen(false); setFriendsOpen(false); setLeaderboardOpen(false);
    fromTrainRef.current = false;
    if (id === "home") { goHome(); return; }
    if (id === "games") { openGames(); return; }
    if (id === "daily") { openDailyTab(); return; }
    if (id === "train") { openTrain(); return; }
    if (id === "blitz") { openTrain(); openBlitzPicker(); return; }
    if (id === "tricks") { openTrain(); trainGo(openMagic)(); return; }
    if (id === "matchsticks") { openTrain(); trainGo(openDojo)(); return; }
    if (id === "cards") { window.dispatchEvent(new CustomEvent("vedank:collection")); return; }
    if (id === "invite") { window.dispatchEvent(new CustomEvent("vedank:invite")); return; }
    if (id === "tree") { goHome(); if (tree) setTreeOpen(true); return; }
    if (id === "rank") { goHome(); if (!guestLocked("rank") && !leaderboardOpen) void toggleLeaderboard(); return; }
    if (id === "friends") { goHome(); if (!guestLocked("friends")) void openFriends(); return; }
    if (id === "review") {
      goHome();                              /* nothing to fix: Home is the page */
      if (!guest) await startReview().catch(() => {});
      return;
    }
    if (id === "lesson") {
      const at = TOPICS.findIndex((tp) => topicProgressOf(progress, tp.id).cleared < STAGE_COUNT);
      goHome();
      if (at < 0) return;                    /* every lesson done */
      if (guest && at >= GUEST_TOPICS) { setLockOpen("topic"); return; }
      continueStage(TOPICS[at].id, topicProgressOf(progress, TOPICS[at].id).cleared + 1);
      return;
    }
    if (id === "party") { setPartyFirst("tug"); setPartyOpen(0); setView("party"); return; }
    if (PARTY_GAMES.includes(id as PartyGame) && id !== "space" && id !== "river") {
      setPartyFirst(id as PartyGame); setPartyOpen((n) => n + 1); setView("party");
      return;
    }
    openGames();                             /* Back from the game leads to Play */
    if (id === "crossmath" || id === "slide") { const v = id; shelf(() => setView(v), v)(); return; }
    launchGame(id);
    gameFromHomeRef.current = false;
  }
  const goToRef = useRef(goTo);
  const goPending = useRef<string | null>(null);
  useEffect(() => { goToRef.current = goTo; });
  useEffect(() => {
    const go = (id: string) => { track("notification_page", { page: id }); void goToRef.current(id); };
    /* opened by the tap: wait for the first screen (saved bests, unlocks) */
    const id = goId(window.location.pathname === "/" ? `/${window.location.search}` : "");
    if (id) {
      goPending.current = id;
      window.history.replaceState(window.history.state, "", "/");
    }
    const t0 = setTimeout(() => {
      const to = goPending.current;
      goPending.current = null;
      if (to) go(to);
    }, 350);
    /* already open: the service worker (public/sw.js) or the store app's own
       reminder (lib/native.ts) says where to go, with no reload */
    const onMsg = (e: MessageEvent) => {
      const to = e.data?.type === "vedank:go" ? goId(String(e.data.url)) : null;
      if (!to) return;
      e.ports[0]?.postMessage("ok");
      go(to);
    };
    const onGo = (e: Event) => { const to = goId(String((e as CustomEvent<string>).detail)); if (to) go(to); };
    navigator.serviceWorker?.addEventListener("message", onMsg);
    window.addEventListener("vedank:go", onGo);
    return () => { clearTimeout(t0); navigator.serviceWorker?.removeEventListener("message", onMsg); window.removeEventListener("vedank:go", onGo); };
  }, []);

  /* The other half of guest play: someone who just signed up arrives here with
     their guest run still in localStorage. Hand it to the server once, merge
     the result into what is on screen, and clear the key so it cannot be
     re-imported into a second account later. */
  const adoptedRef = useRef(false);
  useEffect(() => {
    if (guest || adoptedRef.current) return;
    adoptedRef.current = true;
    let raw: string | null = null;
    try {
      raw = localStorage.getItem("sutraSprint.guestProgress");
    } catch {}
    if (!raw) return;
    (async () => {
      try {
        const saved = JSON.parse(raw) as ProgressState;
        if (!saved?.topics || !Object.keys(saved.topics).length) return;
        const res = await importGuestProgressAction(saved);
        if (!res.ok) return;
        setProgress((prev) => {
          const topics = { ...prev.topics };
          for (const [id, row] of Object.entries(saved.topics)) {
            const cur = topics[id] ?? { cleared: 0, stageStars: {} };
            const stars = { ...cur.stageStars };
            for (const [k, v] of Object.entries(row.stageStars ?? {})) {
              stars[k] = Math.max(stars[k] || 0, Number(v) || 0);
            }
            topics[id] = { cleared: Math.max(cur.cleared, row.cleared || 0), stageStars: stars };
          }
          return { ...prev, topics };
        });
        spawnToast(
          lang === "ja" ? "おためしの記録を引き継ぎました！" : "Your guest progress was saved!",
          null
        );
      } catch {}
      try {
        localStorage.removeItem("sutraSprint.guestProgress");
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guest]);

  /* A guest's progress lives in the browser until they make an account.
     Written on every change rather than on unload: a phone tab can be killed
     without ever firing one. */
  const GUEST_KEY = "sutraSprint.guestProgress";
  useEffect(() => {
    if (!guest) return;
    try {
      localStorage.setItem(GUEST_KEY, JSON.stringify(progress));
    } catch {}
  }, [guest, progress]);

  /* ---------- notifications ----------
     Opt-in and reversible, and the row only appears when the server actually
     has VAPID keys and the browser supports push — a toggle that cannot work
     is worse than no toggle. The permission prompt is only ever raised by the
     tap, never on load. */
  const [pushKey, setPushKey] = useState<string | null>(null);
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    (async () => {
      try {
        const st = await pushStatusAction();
        if (!st.configured || !st.publicKey) return;
        setPushKey(st.publicKey);
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        setPushOn(!!sub);
        if (!sub) return;
        if (guest) {
          /* tells the evening reminder this guest already played today */
          void touchGuestPushAction(sub.endpoint, langRef.current);
        } else {
          /* a guest who signed up: move this browser onto the account */
          void savePushSubscriptionAction(sub.toJSON()).then(() => removeGuestPushAction(sub.endpoint)).catch(() => {});
        }
      } catch {}
    })();
  }, [guest]);

  async function togglePush() {
    if (!pushKey || pushBusy) return;
    setPushBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        if (guest) await removeGuestPushAction(existing.endpoint);
        else await removePushSubscriptionAction(existing.endpoint);
        await existing.unsubscribe();
        setPushOn(false);
      } else {
        const perm = await Notification.requestPermission();
        track("push_permission", { result: perm });
        if (perm !== "granted") {
          spawnToast(lang === "ja" ? "通知はブロックされています" : "Notifications are blocked", null);
          return;
        }
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(pushKey),
        });
        const res = guest ? await saveGuestPushAction(sub.toJSON(), lang) : await savePushSubscriptionAction(sub.toJSON());
        if (res.ok) {
          setPushOn(true);
          spawnToast(lang === "ja" ? "通知をオンにしました" : "Notifications on", null);
        } else {
          await sub.unsubscribe();
        }
      }
    } catch {
      spawnToast(lang === "ja" ? "通知を設定できませんでした" : "Could not set up notifications", null);
    } finally {
      setPushBusy(false);
    }
  }

  /* Notifications are written in the player's language: keep the server's
     copy in step when they switch (signed-in → their account; guest → their
     browser's subscription). The first render is the language it already has. */
  const langSynced = useRef<string | null>(null);
  useEffect(() => {
    if (langSynced.current === null) { langSynced.current = lang; return; }
    if (langSynced.current === lang) return;
    langSynced.current = lang;
    if (!guest) { void savePreferredLangAction(lang).catch(() => {}); return; }
    if (!("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription())
      .then((sub) => { if (sub) void touchGuestPushAction(sub.endpoint, lang); }).catch(() => {});
  }, [lang, guest]);

  /* ---------- asking for notifications when the app opens ----------
     The browser's permission dialog can only follow a tap, so the buddy asks
     with a pop-up shortly after the app opens; the player's "Yes" is the tap.
     "Not now" waits a week and asks once more, then stops. On an iPhone that
     is not installed to the Home Screen push cannot work, so the same sheet
     explains Add to Home Screen instead. */
  const [pushAsk, setPushAsk] = useState<null | "push" | "ios">(null);
  /* which of the asks to show — picked when the sheet opens, so it
     differs from one time to the next */
  const [askLine, setAskLine] = useState(0);
  const isIosBrowser = () => {
    if (typeof navigator === "undefined") return false;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    return ios && !standalone;
  };
  function shouldAskPush(): null | "push" | "ios" {
    let asked: { n: number; at: number } = { n: 0, at: 0 };
    try { asked = JSON.parse(localStorage.getItem("sutraSprint.pushAsked") || "null") || asked; } catch {}
    if (asked.n >= 2 || (asked.n === 1 && Date.now() - asked.at < 7 * 86400_000)) return null;
    if (isIosBrowser()) return "ios";
    if (!pushKey || pushOn) return null;
    if (typeof Notification === "undefined" || Notification.permission === "denied") return null;
    return "push";
  }
  function markAsked() {
    try {
      const asked = JSON.parse(localStorage.getItem("sutraSprint.pushAsked") || "null") || { n: 0, at: 0 };
      localStorage.setItem("sutraSprint.pushAsked", JSON.stringify({ n: asked.n + 1, at: Date.now() }));
    } catch {}
  }
  /* The picture-story plays the first time the game opens; the menu replays it.
     The notification ask waits until it is closed. */
  const [storyOpen, setStoryOpen] = useState(false);
  /* eslint-disable react-hooks/set-state-in-effect -- first-open check needs localStorage, so it runs after mount */
  useEffect(() => {
    let seen = false;
    try { seen = !!localStorage.getItem("sutraSprint.storySeen"); } catch {}
    if (!seen) setStoryOpen(true);
    /* the opening screen is always Play, the games menu, with its saved
       bests loaded. (The guided tour runs the first time Home is opened.) A
       deep link (a room, a class, a duel) that has already moved on is left
       alone. */
    if (viewRef.current === "games") openGames();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* eslint-enable react-hooks/set-state-in-effect */
  function closeStory() {
    setStoryOpen(false);
    try { localStorage.setItem("sutraSprint.storySeen", "1"); } catch {}
  }

  /* The guided tour: once, after the story, on Home. The menu replays it. */
  const [tourOpen, setTourOpen] = useState(false);
  const tourChecked = useRef(false);
  useEffect(() => {
    if (tourChecked.current || storyOpen || menuOpen || view !== "home") return;
    let done = false;
    try { done = !!localStorage.getItem(TOUR_KEY); } catch {}
    if (done) { tourChecked.current = true; return; }
    /* marked only once it actually opens: a re-render while the app is
       still settling must not cancel it for good */
    const t = setTimeout(() => { tourChecked.current = true; setTourOpen(true); }, 900);
    return () => clearTimeout(t);
  }, [storyOpen, view, menuOpen]);

  /* A moment after opening, once the push status is known (pushKey is read
     asynchronously), so the sheet does not flash on top of the first paint. */
  const askedThisOpen = useRef(false);
  useEffect(() => {
    if (askedThisOpen.current || storyOpen || tourOpen) return;
    if (!isIosBrowser() && !pushKey) return;        /* still loading the status */
    askedThisOpen.current = true;
    const id = setTimeout(() => {
      const kind = shouldAskPush();
      if (kind) { setAskLine(pickAskLine(guest)); setPushAsk(kind); markAsked(); }
    }, 1500);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guest, pushKey, storyOpen, tourOpen]);
  /* dev only: ?askpush=push|ios shows the sheet for a look */
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const v = new URLSearchParams(window.location.search).get("askpush");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dev-only preview switch
    if (v === "push" || v === "ios") { setAskLine(pickAskLine(guest)); setPushAsk(v); }
  }, []);

  /* ---------- add to home screen ----------
     Chrome and Edge fire beforeinstallprompt and suppress their own banner if
     you call preventDefault; keeping the event lets the game offer the install
     from the profile sheet, where it reads as a choice rather than a nag.
     Safari never fires it, so the button simply never appears there. */
  const installEvtRef = useRef<Event | null>(null);
  const [canInstall, setCanInstall] = useState(false);
  useEffect(() => {
    function onPrompt(e: Event) {
      e.preventDefault();
      installEvtRef.current = e;
      setCanInstall(true);
    }
    function onInstalled() {
      installEvtRef.current = null;
      setCanInstall(false);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function onInstall() {
    const evt = installEvtRef.current as (Event & { prompt?: () => Promise<void> }) | null;
    if (!evt?.prompt) return;
    track("install_click");
    await evt.prompt();
    try {
      const choice = await (evt as Event & { userChoice?: Promise<{ outcome: string }> }).userChoice;
      if (choice) track("install_result", { outcome: choice.outcome });
    } catch {}
    installEvtRef.current = null;
    setCanInstall(false);
  }

  /* ---------- "install the app" banner on Home ----------
     Shown at the top of Home, for guests and signed-in players alike, whenever the game is still running in
     a browser tab: on Android/desktop Chrome a button runs the real install
     prompt; on iPhone it opens the Add-to-Home-Screen steps (Safari has no
     install prompt). Dismissing hides it for 5 days; an installed app never
     sees it. Hidden until mounted so server and client render the same. */
  const [installBanner, setInstallBanner] = useState(false);
  /* installable at all (ignores the banner's dismissal): drives the menu row */
  const [installable, setInstallable] = useState(false);
  /* eslint-disable react-hooks/set-state-in-effect -- needs window/localStorage, so it can only be decided after mount */
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) { setInstallBanner(false); setInstallable(false); return; }
    setInstallable(canInstall || isIosBrowser());
    let until = 0;
    try { until = Number(localStorage.getItem("sutraSprint.installHideUntil") || 0); } catch {}
    setInstallBanner(Date.now() > until && (canInstall || isIosBrowser()));
  }, [canInstall]);
  /* eslint-enable react-hooks/set-state-in-effect */
  function hideInstallBanner() {
    setInstallBanner(false);
    try { localStorage.setItem("sutraSprint.installHideUntil", String(Date.now() + 5 * 86400_000)); } catch {}
  }

  /* ---------- keyboard play ----------
     On a laptop the whole game was mouse-only: you could type an answer but
     not pick a tile, and Blitz is a speed mode where reaching for the mouse
     is the slow part. Number keys pick the nth option, Enter checks or moves
     on, Escape goes back. */
  const keyableModes = ["choice", "target", "balloon", "numberline", "arcade", "catch"];
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      /* Never steal a keystroke aimed at a field. */
      const el = document.activeElement;
      const typing =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement ||
        (el instanceof HTMLElement && el.isContentEditable);

      if (e.key === "Escape" && !typing) {
        if (view !== "home") {
          e.preventDefault();
          handleBack();
        }
        return;
      }

      if (view === "practice" && curProblem) {
        if (e.key === "Enter" && checkEnabled && !typing) {
          e.preventDefault();
          checkPractice();
          return;
        }
        if (typing) return;
        const n = Number(e.key);
        if (!Number.isInteger(n) || n < 1) return;
        if (curMode === "truefalse") {
          if (n <= 2) {
            e.preventDefault();
            submitSelection(n === 1);
          }
          return;
        }
        if (!keyableModes.includes(curMode)) return;
        /* The number line is drawn in ascending order, so key 1 has to mean
           the leftmost dot, not the first element of the unsorted array. */
        const opts = curMode === "numberline" ? [...tileOptions].sort((a, b) => a - b) : tileOptions;
        const pick = opts[n - 1];
        if (pick === undefined || eliminated.includes(pick)) return;
        e.preventDefault();
        submitSelection(pick);
        return;
      }

      if (view === "blitz" && blitzProblem && !typing) {
        const n = Number(e.key);
        if (Number.isInteger(n) && n >= 1 && n <= blitzOptions.length) {
          e.preventDefault();
          onBlitzSelect(blitzOptions[n - 1]);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, curMode, curProblem, tileOptions, eliminated, checkEnabled, blitzProblem, blitzOptions]);

  /* the peeking buddy: not inside a game or a battle (nothing to say there),
     with a dot when something is waiting to be claimed or fixed */
  return (
    <div id="app" data-skin={skin.skinId} data-season={xmas ? "xmas" : undefined} data-menus={xmas && onMenus ? "" : undefined}>
      <div className="sparkle-field">
        {sparkles.map((s, i) => (
          <span
            key={i}
            style={{ left: `${s.left}%`, top: `${s.top}%`, animationDelay: `${s.delay}s`, fontSize: `${s.size}px` }}
          >
            {sparkleGlyphs[i % sparkleGlyphs.length]}
          </span>
        ))}
      </div>

      {/* 🎄 in a game the page behind is covered, so a light snowfall drifts over
          the screen instead: small, see-through, and never in the way of a tap */}
      {xmas && !onMenus && (
        <div className="snow-over" aria-hidden="true">
          {sakura.map((s, i) => (
            <span key={i} style={{ left: `${(s.left * 7 + 13) % 98}%`, animationDelay: `-${s.delay + i * 1.3}s`, animationDuration: `${s.duration + 3}s`, "--d": `${7 + (s.size % 9)}px`, "--sway": `${s.sway / 2}px` } as React.CSSProperties} />
          ))}
        </div>
      )}
      <div className="sakura-field">
        {sakura.map((s, i) => (
          <span
            key={i}
            style={{
              left: `${s.left}%`,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.duration}s`,
              fontSize: `${s.size}px`,
              "--sway": `${s.sway}px`,
            } as React.CSSProperties}
          >
            {xmas ? <i className="snowball" style={{ "--d": `${10 + (s.size % 12)}px` } as React.CSSProperties} /> : "🍁"}
          </span>
        ))}
      </div>

      <header>
        {xmas && onMenus && <XmasOrnaments />}
        {(view === "home" || view === "games" || view === "train" || dailyTab) && (
          <button className="back-btn avatar-btn" aria-label={t.menu.accountLabel} onClick={() => setMenuOpen((o) => !o)}>
            {(user.name?.[0] || user.email?.[0] || "?").toUpperCase()}
          </button>
        )}
        {/* the tree logo goes Home from anywhere (on Home: back to the top) */}
        <button className="header-home" onClick={goHome} aria-label={ja ? "ホームへ" : "Go to home"}>
          <img src="/brand/vedank-mark.png" alt="" className="header-mark" />
        </button>
        <div className="header-title">
          {/* VedAnk on every page, in the logo's lettering and teal; the line
              under it says where you are: Sprint on Play, Vedic Math on Home,
              the page's own name everywhere else */}
          <h1 className="brand">
            <span className="brand-word">VedAnk</span>
            <small className="brand-sub" style={{ "--em": headerEm } as React.CSSProperties}>{headerSub}</small>
          </h1>
        </div>
        <div className="stats-row">
          <button className={`stat stat-flame${dailyStreak > 0 ? " lit" : ""}`} onClick={() => openShare("streak")} aria-label={`${t.share.statStreak} ${dailyStreak}, ${t.share.shareBtn}`}>
            <span aria-hidden="true"><StreakIcon lit={dailyStreak > 0} /></span> {dailyStreak}
          </button>
          <button className={`stat stat-cards${cardPop ? " pop" : ""}`} onClick={() => window.dispatchEvent(new CustomEvent("vedank:collection"))} aria-label={ja ? `偉人カード ${cardCount}まい・図鑑を見る` : `${cardCount} Great Minds cards, open the collection`}>
            <span aria-hidden="true"><UiIcon name="card" size="1.15em" /></span> {cardCount}
          </button>
          <button className="stat stat-heart" onClick={() => openShare("level")} aria-label={`${t.share.statHearts} ${hearts}, ${t.share.shareBtn}`}>
            <span aria-hidden="true"><UiIcon name="heart" size="1.15em" /></span> {hearts}
          </button>
        </div>
      </header>

      {menuOpen && (
        <>
          <div className="menu-overlay" onClick={() => setMenuOpen(false)} />
          <div className="account-menu">
            <div className="account-menu-head">
              <div className="avatar-btn avatar-lg">{(user.name?.[0] || user.email?.[0] || "?").toUpperCase()}</div>
              <div>
                <div className="account-name">{guest ? (lang === "ja" ? "ゲスト" : "Guest") : user.name || t.menu.player}</div>
                <div className="account-email">{guest ? (lang === "ja" ? "このブラウザにだけ保存中" : "Saved in this browser only") : user.email}</div>
              </div>
            </div>
            {installable && (
              <button className="menu-row menu-row-install" onClick={() => { if (canInstall) void onInstall(); else { setMenuOpen(false); setPushAsk("ios"); } }}>
                <span>📲 {lang === "ja" ? "ホーム画面に追加" : "Add to home screen"}</span>
                <span className="menu-row-val">{lang === "ja" ? "インストール" : "Install"}</span>
              </button>
            )}
            {pushKey && (
              <button className="menu-row" onClick={togglePush} disabled={pushBusy}>
                <span>🔔 {lang === "ja" ? "通知" : "Notifications"}</span>
                <span className="menu-row-val">
                  {pushBusy ? "…" : pushOn ? (lang === "ja" ? "オン" : "On") : (lang === "ja" ? "オフ" : "Off")}
                </span>
              </button>
            )}
            {/* grouped rows: tap a heading to open it */}
            <button className={`menu-row menu-group${menuGroup === "settings" ? " open" : ""}`} onClick={() => setMenuGroup((g) => (g === "settings" ? null : "settings"))} aria-expanded={menuGroup === "settings"}>
              <span>⚙️ {ja ? "設定" : "Settings"}</span>
              <span className="menu-row-val">{sound.on ? "🔊" : "🔇"} · {lang === "ja" ? "日本語" : "EN"} <i className="menu-chev">›</i></span>
            </button>
            {menuGroup === "settings" && (
              <div className="menu-sub-list">
              <button className="menu-row menu-sub" onClick={sound.toggle}>
                <span>{sound.on ? "🔊" : "🔇"} {t.menu.sound}</span>
                <span className="menu-row-val">{sound.on ? t.menu.on : t.menu.off}</span>
              </button>
              <button className="menu-row menu-sub" onClick={theme.cycle}>
                <span>{theme.theme === "dark" ? "🌙" : theme.theme === "light" ? "☀️" : "🕒"} {t.menu.theme}</span>
                <span className="menu-row-val">{theme.theme === "system" ? (ja ? "自動（昼は☀️・夜は🌙）" : "Auto (☀️ day, 🌙 night)") : theme.theme === "light" ? t.menu.light : t.menu.dark}</span>
              </button>
              <button className="menu-row menu-sub" onClick={langHook.toggle}>
                <span>🌐 {t.menu.language}</span>
                <span className="menu-row-val">{lang === "ja" ? "日本語" : "English"}</span>
              </button>
              <button className="menu-row menu-sub" onClick={() => setSkinsOpen((o) => !o)}>
                <span>🎨 {ja ? "衣装とテーマ" : "Outfit & theme"}</span>
                <span className="menu-row-val">{skinName(activeSkin, ja)}</span>
              </button>
              {skinsOpen && (
                <div className="skins-panel">
                  {SKINS.map((s) => {
                    const ja = lang === "ja";
                    const unlocked = s.unlocked({ level: li.level, bossClears, solvedCount });
                    return (
                      <button
                        key={s.id}
                        className={`skin-row${skin.skinId === s.id ? " active" : ""}${unlocked ? "" : " locked"}`}
                        disabled={!unlocked}
                        onClick={() => unlocked && skin.selectSkin(s.id)}
                      >
                        <span className="skin-row-preview" style={{ background: s.swatch }}>
                          <Buddy skinId={s.id} mood="happy" animated={false} />
                        </span>
                        <span className="skin-row-body">
                          <span className="skin-row-name">
                            {skinName(s, ja)}
                            {!unlocked && <span className="skin-row-lock" aria-hidden="true"> 🔒</span>}
                          </span>
                          <span className="skin-row-note">
                            {unlocked ? skinBlurb(s, ja) : skinUnlockLabel(s, ja)}
                          </span>
                        </span>
                        {skin.skinId === s.id && <span className="skin-row-check" aria-hidden="true">◯</span>}
                      </button>
                    );
                  })}
                </div>
              )}
              </div>
            )}
            <button className={`menu-row menu-group${menuGroup === "watch" ? " open" : ""}`} onClick={() => setMenuGroup((g) => (g === "watch" ? null : "watch"))} aria-expanded={menuGroup === "watch"}>
              <span>📺 {ja ? "見る" : "Watch"}</span>
              <span className="menu-row-val"><i className="menu-chev">›</i></span>
            </button>
            {menuGroup === "watch" && (
              <div className="menu-sub-list">
              <button className="menu-row menu-sub" onClick={() => { setMenuOpen(false); goHome(); setTimeout(() => setTourOpen(true), 400); }}>
                <span>🧭 {ja ? "使い方ツアー" : "How to use the app"}</span>
                <span className="menu-row-val">{ja ? "もう一度" : "Replay"}</span>
              </button>
              <button className="menu-row menu-sub" onClick={() => { setMenuOpen(false); setStoryOpen(true); }}>
                <span>📖 {lang === "ja" ? "ものがたりを見る" : "Watch the story"}</span>
                <span className="menu-row-val">▶</span>
              </button>
              </div>
            )}
            {/* the class (and, in Japanese, Ray's own classes) as plain rows,
                not tucked inside a group */}
            {classesEnabled && lang === "ja" && <button className="menu-row" onClick={() => { setMenuOpen(false); setClassesFrom("menu"); }}>
              <span>🧮 Ray（礼）先生と学ぶ（授業）</span>
              <span className="menu-row-val">›</span>
            </button>}
            <button className="menu-row" onClick={() => { setMenuOpen(false); setClassOpen(true); setClassNote(null); refreshClasses(); }}>
              <span>🏫 {ja ? "クラス" : "Class"}</span>
              <span className="menu-row-val">
                {enrolled.length ? enrolled[0].name : ja ? "未参加" : "Not joined"}
              </span>
            </button>
            <button className="menu-row menu-row-invite" onClick={() => { setMenuOpen(false); setInvite({}); track("invite_open"); }}>
              <span>🎁 {ja ? "友だちを招待" : "Invite friends"}</span>
              <span className="menu-row-val">{ja ? "シェア" : "Share"}</span>
            </button>
            <button className="menu-row" onClick={() => { setMenuOpen(false); openFriends(); }}>
              <span>👥 {lang === "ja" ? "友だちとあそぶ" : "Play with friends"}</span>
              <span className="menu-row-val">
                {friends.length}{pendingDuels > 0 ? ` · ⚔️ ${pendingDuels}` : ""}
              </span>
            </button>
            <button className={`menu-row menu-group${menuGroup === "rewards" ? " open" : ""}`} onClick={() => setMenuGroup((g) => (g === "rewards" ? null : "rewards"))} aria-expanded={menuGroup === "rewards"}>
              <span>🏆 {ja ? "ごほうび" : "Rewards"}</span>
              <span className="menu-row-val">🃏 {Object.keys(ownedCards()).length}/{CARDS.length} <i className="menu-chev">›</i></span>
            </button>
            {menuGroup === "rewards" && (
              <div className="menu-sub-list">
              <button className="menu-row menu-sub" onClick={() => { setMenuOpen(false); window.dispatchEvent(new CustomEvent("vedank:collection")); }}>
                <span>🃏 {ja ? "偉人カード図鑑" : "Great Minds cards"}</span>
                <span className="menu-row-val mono">{Object.keys(ownedCards()).length}/{CARDS.length}</span>
              </button>
              <button className="menu-row menu-sub" onClick={() => { setMenuOpen(false); setAchievementsOpen(true); }}>
                <span>🏅 {lang === "ja" ? "実績バッジ" : "Badges"}</span>
                <span className="menu-row-val">→</span>
              </button>
              </div>
            )}
            <button className="menu-row" onClick={() => { setMenuOpen(false); setShopOpen(true); refreshShop(); }}>
              <span>🛍️ {lang === "ja" ? "ショップ" : "Shop"}</span>
              <span className="menu-row-val mono">💎 {gemBalance ?? "…"}</span>
            </button>
            {isAdmin && (
              <>
                <div className="menu-divider" />
                <a className="menu-row menu-row-link" href="/admin">
                  <span>🛡️ Admin · Signups</span>
                  <span className="menu-row-val">→</span>
                </a>
              </>
            )}
            <div className="menu-divider" />
            {guest ? (
              <>
                {/* one door: the sign-up page links to sign-in for anyone who has an account */}
                <a className="menu-row menu-row-link menu-row-signup" href="/signup?from=%2F">
                  <span>✨ {lang === "ja" ? "無料アカウントにログイン" : "Sign in to your free account"}</span>
                  <span className="menu-row-val">→</span>
                </a>
              </>
            ) : (
              <>
                <button className="menu-row menu-row-danger" onClick={() => signOut({ redirectTo: "/login" })}>
                  <span>⏻ {t.menu.signOut}</span>
                </button>
                <a className="menu-row menu-row-quiet" href={lang === "ja" ? "/privacy" : "/privacy#en"}>
                  <span>{lang === "ja" ? "プライバシーポリシー" : "Privacy policy"}</span>
                </a>
                {/* deleting the account: a second, explained step before anything happens */}
                {!delAsk ? (
                  <button className="menu-row menu-row-quiet" onClick={() => setDelAsk(true)}>
                    <span>{lang === "ja" ? "アカウントを削除" : "Delete account"}</span>
                  </button>
                ) : (
                  <div className="menu-delete">
                    <b>{lang === "ja" ? "アカウントを完全に削除しますか？" : "Delete your account for good?"}</b>
                    <p>{lang === "ja" ? "レベル、星、連続記録、友だち、クラスの記録がすべて消えて、もとにもどせません。" : "Your level, stars, streaks, friends and class records are all erased. This cannot be undone."}</p>
                    <div className="menu-delete-btns">
                      <button className="btn" onClick={() => setDelAsk(false)} disabled={delBusy}>{lang === "ja" ? "やめる" : "Cancel"}</button>
                      <button className="btn menu-delete-go" disabled={delBusy} onClick={async () => {
                        setDelBusy(true);
                        try { const r = await deleteMyAccountAction("DELETE"); if ("ok" in r) { await signOut({ redirectTo: "/login" }); return; } } catch {}
                        setDelBusy(false);
                      }}>{delBusy ? "…" : (lang === "ja" ? "削除する" : "Delete")}</button>
                    </div>
                  </div>
                )}
              </>
            )}
            <p className="menu-copyright">© 2026 VedAnk Academy<br />{lang === "ja" ? "無断転載・複製を禁じます" : "All rights reserved."}</p>
          </div>
        </>
      )}

      {compBoard && (
        <>
          <div className="menu-overlay" onClick={() => setCompBoard(null)} />
          <div className="comp-board">
            <div className="comp-board-head">
              <span>🏅 {compBoard.name}</span>
              <button className="share-close" onClick={() => setCompBoard(null)} aria-label={t.share.close}>✕</button>
            </div>
            {compBoard.rows.length === 0 ? (
              <div className="friend-empty">{ja ? "まだ結果がありません。" : "No results yet."}</div>
            ) : (
              <ol className="comp-board-list">
                {compBoard.rows.map((r) => (
                  <li
                    key={r.userId}
                    className={`comp-board-row rank-${r.rank <= 3 ? r.rank : "n"}${r.name === (user.name ?? "") ? " me" : ""}`}
                  >
                    <span className="comp-rank mono">{r.rank}</span>
                    <span className="comp-who">{r.name}</span>
                    <span className="comp-detail mono">
                      {r.correct} · {(r.elapsedMs / 1000).toFixed(0)}s
                    </span>
                    <span className="comp-score mono">{r.score}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}

      {blitzPicker && (
        <>
          <div className="menu-overlay" onClick={() => setBlitzPicker(false)} />
          <div className="sheet-panel">
            <div className="sheet-panel-title">
              <span>⚡ {ja ? "スピードクイズのレベル" : "Choose your Speed Quiz"}</span>
              <button className="share-close" onClick={() => setBlitzPicker(false)} aria-label={t.share.close}>✕</button>
            </div>
            {blitzHard && (
              <div className="lvl-hard">
                <b><LeagueBadge tier={BLITZ_HARD_MIN_TIER} /> {ja ? `${rankLeague(BLITZ_HARD_MIN_TIER).nameJa}リーグ以上・木〜日はハードモード` : `${rankLeague(BLITZ_HARD_MIN_TIER).name} League and up: hard mode Thu to Sun`}</b>
                <span>{ja ? "問題が1段むずかしく、選択肢は下2けたが同じ。ちゃんと計算しよう！" : "Questions one step harder, and every option ends in the same two digits. Work it out!"}</span>
              </div>
            )}
            <div className="lvl-list">
              {BLITZ_LEVELS.map((L) => (
                <button key={L.id} className="lvl-row" onClick={() => startBlitz(L.id)}>
                  <span className="lvl-icon">{L.icon}</span>
                  <span className="lvl-body">
                    <span className="lvl-name">
                      {ja ? L.nameJa : L.name}
                      <span className="lvl-clock mono">{(L.startMs / 1000).toFixed(0)}s</span>
                    </span>
                    <span className="lvl-blurb">{ja ? L.blurbJa : L.blurb}</span>
                  </span>
                  <span className="lvl-best">
                    {blitzBests[L.id] ? (
                      <>
                        <span className="lvl-best-num mono">{blitzBests[L.id]}</span>
                        <span className="lvl-best-lab">{t.blitz.best}</span>
                      </>
                    ) : (
                      <span className="lvl-best-new">{ja ? "はじめて" : "new"}</span>
                    )}
                  </span>
                </button>
              ))}
            </div>
            <div className="lvl-foot">
              {ja
                ? "暗算でとける問題だけが出ます。"
                : "Only questions you can do in your head."}
            </div>
          </div>
        </>
      )}

      {classOpen && (
        <>
          <div className="menu-overlay" onClick={() => setClassOpen(false)} />
          <div className="sheet-panel">
            <div className="sheet-panel-title sheet-title-stay">
              <span>🏫 {ja ? "クラス" : "Class"}</span>
              <span className="sheet-panel-count">{enrolled.length}</span>
              <button className="sheet-x" onClick={() => setClassOpen(false)} aria-label={t.share.close}>✕</button>
            </div>

            <div className="friend-add">
              <input
                className="friend-add-input mono"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                placeholder={ja ? "クラスコード" : "Class code"}
                aria-label={ja ? "クラスコードを入力" : "Enter a class code"}
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={5}
              />
              <button className="friend-add-btn" onClick={onJoinClass} disabled={!classCode.trim()}>
                {ja ? "参加" : "Join"}
              </button>
            </div>
            {classNote && <div className="friend-note">{classNote}</div>}

            <div className="friend-list">
              {enrolled.map((e) => {
                const ranked = [...e.groups].sort((a, b) => b.stars - a.stars);
                const myRank = e.group ? ranked.findIndex((g) => g.id === e.group!.id) + 1 : 0;
                return (
                  <div key={e.id} className="my-class">
                    <div className="friend-row">
                      <span className="friend-avatar">🏫</span>
                      <div className="friend-body">
                        <div className="friend-name">{e.name}</div>
                        <div className="friend-sub">{e.teacherName}{ja ? " 先生" : ""}</div>
                      </div>
                      <button
                        className="friend-remove"
                        aria-label={ja ? "退出" : "Leave"}
                        onClick={async () => {
                          if (!confirm(ja ? `「${e.name}」から退出しますか？` : `Leave ${e.name}?`)) return;
                          await leaveClassAction(e.id);
                          refreshClasses();
                        }}
                      >
                        ✕
                      </button>
                    </div>
                    {e.group ? (
                      <div className="my-team" style={{ ["--gc" as string]: e.group.color }}>
                        <div className="my-team-head">
                          <span className="my-team-emoji">{e.group.emoji}</span>
                          <div className="my-team-body">
                            <div className="my-team-label">{ja ? "きみのチーム" : "Your team"}</div>
                            <div className="my-team-name">{e.group.name}</div>
                          </div>
                          <div className="my-team-stars">
                            <b className="mono">⭐ {e.group.stars}</b>
                            {e.groups.length > 1 && <small>{myRank === 1 && e.group.stars > 0 ? (ja ? "👑 1位！" : "👑 1st!") : (ja ? `${myRank}位` : `#${myRank}`)}</small>}
                          </div>
                        </div>
                        {e.group.mates.length > 0 && (
                          <div className="my-team-mates">
                            {e.group.mates.map((m, i) => <span key={i}>{m}</span>)}
                          </div>
                        )}
                        {e.groups.length > 1 && (
                          <div className="my-team-table">
                            {ranked.map((g) => (
                              <div key={g.id} className={g.id === e.group!.id ? "me" : ""}>
                                <span>{g.emoji} {g.name}</span><b className="mono">⭐ {g.stars}</b>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="my-team-tip">{ja ? "がんばると先生がチームに⭐をくれるよ！" : "Your teacher gives your team ⭐ for great work!"}</div>
                      </div>
                    ) : (
                      e.groups.length > 0 && <div className="friend-note">{ja ? "まだチームに入っていません。先生が決めてくれるよ。" : "You're not in a team yet, your teacher will put you in one."}</div>
                    )}
                  </div>
                );
              })}
              {enrolled.length === 0 && (
                <div className="friend-empty">
                  {ja
                    ? "先生からもらったコードを入れてください。"
                    : "Enter the code your teacher gave you."}
                </div>
              )}
            </div>

            {classComps.length > 0 && (
              <div className="duel-history">
                <div className="duel-history-label">{ja ? "コンペティション" : "Competitions"}</div>
                {classComps.slice(0, 6).map((c) => (
                  <div key={c.id} className="duel-row">
                    <span className="duel-vs">{c.name}</span>
                    {c.myScore !== null ? (
                      <button className="duel-accept" onClick={() => openCompBoard(c.id)}>
                        🏅 {ja ? `${c.myRank} 位` : `#${c.myRank}`} · {c.myScore}
                      </button>
                    ) : c.status === "live" ? (
                      <button className="duel-accept" onClick={() => beginCompetition(c)}>
                        ▶ {ja ? "参加する" : "Enter"}
                      </button>
                    ) : (
                      <span className="duel-waiting">{ja ? "終了" : "ended"}</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <a className="quest-review-cta cls-teach-link" href="/classroom">
              🧑‍🏫 {ja ? "先生用：クラスを作る" : teachingCount > 0 ? `Teaching ${teachingCount} class${teachingCount === 1 ? "" : "es"}` : "I'm a teacher, make a class"}
            </a>
          </div>
        </>
      )}

      {lockOpen && (
        <>
          <div className="menu-overlay" onClick={() => setLockOpen(null)} />
          <div className="hint-sheet lock-sheet" role="dialog" aria-modal="true">
            <div className="lock-sheet-icon">{lockOpen === "race-online" ? "🌐" : "🔒"}</div>
            <h3>{lockOpen === "race-online"
              ? (lang === "ja" ? "友だちとあそぶには無料アカウントが必要です" : "Playing with friends needs a free account")
              : (lang === "ja" ? "ここから先はアカウントが必要です" : "Sign up to unlock this")}</h3>
            <p>
              {lockOpen === "race-online"
                ? (lang === "ja"
                  ? "オンラインの部屋では、みんなの名前と答えをサーバーで合わせます。メールだけで無料登録できるよ。🤖 ひとりで（コンピューターと）なら、このまま遊べます。"
                  : "Online rooms match everyone's names and answers on our server. Sign up free with just your email. 🤖 Solo (against the computer) works right now without one.")
                : lang === "ja"
                ? "おためしでは最初の2トピックと一部のゲームが遊べます。無料のアカウントを作ると、すべてのトピック・ゲーム・毎日のチャレンジ・マッチ棒道場が開き、今までの記録もそのまま引き継がれます。"
                : "Guests can play the first two topics and a few games. A free account opens every topic, every game, the Daily Challenge and the Matchstick Puzzles, and keeps the progress you've made so far."}
            </p>
            <a className="btn btn-primary auth-submit" href="/signup?from=%2F">
              {lang === "ja" ? "無料アカウントにログイン" : "Sign in to your free account"}
            </a>
            <button className="btn btn-ghost lock-sheet-later" onClick={() => setLockOpen(null)}>
              {lang === "ja" ? "あとで" : "Not now"}
            </button>
          </div>
        </>
      )}

      {storyOpen && <StoryIntro lang={lang} guest={guest} onDone={closeStory} />}
      {invite && <InviteSheet lang={lang} extra={invite.extra} onClose={() => setInvite(null)} />}
      <RewardsLayer lang={lang} onPlay={launchGame} />
      {tourOpen && view === "home" && <Tour lang={lang} guest={guest} onDone={() => setTourOpen(false)} />}
      {treeOpen && tree && (
        <MyTree tree={tree} droop={treeThirsty} ja={lang === "ja"} reviewCount={reviewCount}
          onReveal={() => { revealTree(); sound.levelUp(); haptic([15, 40, 15]); }}
          onGift={() => { openTreeGift(); sound.levelUp(); confetti.burstCenter(70, 0.45); }}
          onClose={() => setTreeOpen(false)}
          onLesson={() => {
            setTreeOpen(false);
            const tp = TOPICS.find((x) => topicProgressOf(progress, x.id).cleared < STAGE_COUNT) ?? TOPICS[0];
            continueStage(tp.id, Math.min(topicProgressOf(progress, tp.id).cleared + 1, STAGE_COUNT));
          }}
          onDaily={() => { setTreeOpen(false); openDailyTab(); }}
          onReview={() => { setTreeOpen(false); void startReview(); }} />
      )}
      {gameDemo && (
        <GameDemo id={gameDemo.id} lang={lang} onClose={() => setGameDemo(null)}
          onStart={() => { const { id, go, replay } = gameDemo; setGameDemo(null); if (replay) return; track("game_open", { game: id, after_demo: true }); nudgeBest(id); go(); }} />
      )}

      {pushAsk && (
        <>
          <div className="menu-overlay" onClick={() => setPushAsk(null)} />
          <div className={`hint-sheet lock-sheet push-ask${pushAsk === "ios" ? " ios" : ""}`} role="dialog" aria-modal="true">
            <div className="push-ask-dragon" aria-hidden="true">🔔</div>
            {pushAsk === "push" ? (
              <>
                <h3>{ja ? asksFor(guest)[askLine].titleJa : asksFor(guest)[askLine].titleEn}</h3>
                <p>{ja ? asksFor(guest)[askLine].bodyJa : asksFor(guest)[askLine].bodyEn}</p>
                <button className="btn btn-primary auth-submit" onClick={() => { setPushAsk(null); void togglePush(); }} disabled={pushBusy}>
                  🔔 {ja ? asksFor(guest)[askLine].yesJa : asksFor(guest)[askLine].yesEn}
                </button>
                <button className="btn btn-ghost lock-sheet-later" onClick={() => setPushAsk(null)}>{ja ? "あとで" : "Not now"}</button>
              </>
            ) : (
              <>
                <h3>{ja ? "ホーム画面に追加しよう" : "Add me to your Home Screen"}</h3>
                {/* the button comes first so it is never hidden under the browser's toolbar */}
                <button className="btn btn-primary auth-submit push-ask-ok" onClick={() => { setPushAsk(null); hideInstallBanner(); }}>{ja ? "わかった！" : "Got it!"}</button>
                <ol className="push-ask-steps">
                  <li>
                    {ja ? "共有ボタン" : "Tap the Share button"} <span className="push-ask-ico"><svg className="push-ask-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M12 3l-4 4M12 3l4 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 17.5 10H16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg></span> {ja ? "をタップ" : ""}
                    <small>{ja ? "Safari：画面の下 ／ Chrome：右上のアドレスバー" : "Safari: bottom bar · Chrome: top-right, in the address bar"}</small>
                  </li>
                  <li>{ja ? "「ホーム画面に追加」を選ぶ" : "Choose \u201cAdd to Home Screen\u201d"}<small>{ja ? "見えないときは、メニューを下にスクロール" : "Not there? Scroll down the menu"}</small></li>
                  <li>{ja ? "ホーム画面の「インド式数学ゲーム」アイコンからひらく" : "Open \u201cVedAnk Sprint\u201d from your Home Screen"}</li>
                  <li>{ja ? "アプリの中でもう一度ログイン（アプリは別にログインを覚えます）" : "Sign in once inside the app (it keeps its own login)"}</li>
                </ol>
              </>
            )}
          </div>
        </>
      )}

      {classesFrom && lang === "ja" && (
        <>
          <div className="menu-overlay" onClick={() => setClassesFrom(null)} />
          <div className="hint-sheet interest-sheet" role="dialog" aria-modal="true">
            <button className="interest-close" aria-label="閉じる" onClick={() => setClassesFrom(null)}>✕</button>
            <ClassesHero lang="ja" />
            <p className="interest-lede">
              詳しく知りたい方は、下のフォームを送るか、Ray（礼）先生に直接ご連絡ください。
            </p>
            <InterestForm lang="ja" source={classesFrom} onDone={() => setClassesFrom(null)} onClose={() => setClassesFrom(null)} />
          </div>
        </>
      )}

      {friendsOpen && (
        <>
          <div className="menu-overlay" onClick={() => setFriendsOpen(false)} />
          <div className="sheet-panel">
            <div className="sheet-panel-title sheet-title-stay">
              <span>👥 {lang === "ja" ? "フレンド" : "Friends"}</span>
              <span className="sheet-panel-count">{friends.length}</span>
              <button className="sheet-x" onClick={() => setFriendsOpen(false)} aria-label={t.share.close}>✕</button>
            </div>

            <div className="friend-code-box">
              <div className="friend-code-label">
                {lang === "ja" ? "あなたのコード" : "Your code"}
              </div>
              <button className="friend-code mono" onClick={copyFriendCode}>
                {friendCode ?? "…"}
                <span className="friend-code-copy">{codeCopied ? "⭕" : "📋"}</span>
              </button>
              <div className="friend-code-hint">
                {lang === "ja"
                  ? "このコードを友だちに教えると追加してもらえます。"
                  : "Share this code with a friend so they can add you."}
              </div>
            </div>

            <div className="friend-add">
              <input
                className="friend-add-input mono"
                value={addCode}
                onChange={(e) => setAddCode(e.target.value)}
                placeholder="VEDA-XXXXXX"
                aria-label={lang === "ja" ? "フレンドコードを入力" : "Enter a friend code"}
                autoCapitalize="characters"
                spellCheck={false}
              />
              <button className="friend-add-btn" onClick={onAddFriend} disabled={!addCode.trim()}>
                {lang === "ja" ? "追加" : "Add"}
              </button>
            </div>
            {friendNote && <div className="friend-note">{friendNote}</div>}

            {blitzOver && friends.length > 0 && (
              <div className="duel-send">
                <div className="duel-send-label">
                  {lang === "ja"
                    ? `${blitzScore}点で対戦を申し込む`
                    : `Challenge someone to beat ${blitzScore}`}
                </div>
                {friends.map((f) => (
                  <button key={f.id} className="duel-send-row" onClick={() => onChallenge(f.id)}>
                    <span className="duel-send-name">{f.name}</span>
                    <span className="duel-send-go">⚔️ {lang === "ja" ? "送る" : "Send"}</span>
                  </button>
                ))}
              </div>
            )}

            {/* ---- friends race: the class competition, hosted by a player ---- */}
            <div className="race-box">
              <div className="race-head">
                <span className="race-title">
                  🏁 {lang === "ja" ? "フレンド対決レース" : "Friends race"}
                </span>
                {!myLiveRace && friends.length > 0 && (
                  <button className="race-host-btn" onClick={() => setRaceFormOpen((o) => !o)}>
                    {raceFormOpen
                      ? lang === "ja" ? "やめる" : "Cancel"
                      : lang === "ja" ? "＋ 開催する" : "+ Host one"}
                  </button>
                )}
              </div>
              <div className="race-hint">
                {lang === "ja"
                  ? "全員が同じ問題に挑戦。正解数が優先、同点なら速さで決まります。"
                  : "Everyone sits the same paper. Correct answers come first; speed only splits a tie."}
              </div>

              {raceFormOpen && (
                <div className="race-form">
                  <input
                    className="friend-add-input"
                    value={raceName}
                    onChange={(e) => setRaceName(e.target.value)}
                    placeholder={lang === "ja" ? "レース名" : "Name the race"}
                    maxLength={60}
                  />
                  <div className="race-row">
                    <label className="race-field">
                      <span>{lang === "ja" ? "レベル" : "Level"}</span>
                      <select value={raceLevel} onChange={(e) => setRaceLevel(e.target.value)}>
                        {COMP_LEVELS.map((l) => (
                          <option key={l.id} value={l.id}>{l.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="race-field">
                      <span>{lang === "ja" ? "時間" : "Minutes"}</span>
                      <select value={raceMinutes} onChange={(e) => setRaceMinutes(Number(e.target.value))}>
                        {[1, 2, 3, 5, 10].map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <button className="btn btn-primary race-go" onClick={onHostRace}>
                    {lang === "ja" ? "レースを開始" : "Start the race"}
                  </button>
                </div>
              )}
              {raceNote && <div className="friend-note">{raceNote}</div>}

              {friendComps.length === 0 && !raceFormOpen && (
                <div className="friend-empty race-empty">
                  {friends.length === 0
                    ? lang === "ja"
                      ? "フレンドを追加するとレースを開けます。"
                      : "Add a friend and you can host a race."
                    : lang === "ja"
                      ? "まだレースがありません。開催してみよう！"
                      : "No races yet, host one."}
                </div>
              )}

              {friendComps.slice(0, 6).map((c) => (
                <div key={c.id} className="race-row-item">
                  <div className="race-row-body">
                    <div className="race-row-name">{c.name}</div>
                    <div className="race-row-sub mono">
                      {c.hostedByMe ? (lang === "ja" ? "あなたが開催" : "you host") : c.hostName}
                      {" · "}{c.levelName}
                      {" · "}{c.finished}/{c.entrants} {lang === "ja" ? "完走" : "done"}
                    </div>
                  </div>
                  {c.myScore !== null ? (
                    <button className="duel-accept" onClick={() => openCompBoard(c.id)}>
                      🏅 {lang === "ja" ? `${c.myRank} 位` : `#${c.myRank}`}
                    </button>
                  ) : c.status === "live" ? (
                    <button className="duel-accept" onClick={() => beginCompetition(c)}>
                      ▶ {lang === "ja" ? "参加" : "Enter"}
                    </button>
                  ) : (
                    <button className="duel-accept ghost" onClick={() => openCompBoard(c.id)}>
                      {lang === "ja" ? "結果" : "Results"}
                    </button>
                  )}
                  {c.status === "live" && (
                    <button
                      className="race-share"
                      aria-label={lang === "ja" ? "招待リンクを共有" : "Share invite link"}
                      onClick={() => onShareRace(c.id)}
                    >
                      {copiedRace === c.id ? "⭕" : "🔗"}
                    </button>
                  )}
                  {c.hostedByMe && c.status === "live" && (
                    <button
                      className="friend-remove"
                      aria-label={lang === "ja" ? "終了" : "End"}
                      onClick={() => onEndRace(c.id)}
                    >
                      ■
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* ---- standings: the friends list as a table you can place in ---- */}
            {friends.length > 0 && (
              <div className="standings">
                <div className="duel-history-label">
                  {lang === "ja" ? "フレンドランキング" : "Friends standings"}
                </div>
                {[
                  { id: "__me", name: user.name || (lang === "ja" ? "あなた" : "You"), level: li.level, dailyStreak, me: true },
                  ...friends.map((f) => ({ id: f.id, name: f.name, level: f.level, dailyStreak: f.dailyStreak, me: false })),
                ]
                  .sort((a, b) => b.level - a.level || b.dailyStreak - a.dailyStreak || a.name.localeCompare(b.name))
                  .map((r, i) => (
                    <div key={r.id} className={`standings-row${r.me ? " me" : ""}`}>
                      <span className={`standings-rank rank-${i < 3 ? i + 1 : "n"}`}>{i + 1}</span>
                      <span className="standings-name">{r.name}</span>
                      <span className="standings-stat mono">
                        {t.share.statLevel} {r.level} · <StreakIcon size="1em" /> {r.dailyStreak}
                      </span>
                    </div>
                  ))}
              </div>
            )}

            <div className="friend-list">
              {friends.map((f) => (
                <div key={f.id} className="friend-row">
                  <span className="friend-avatar">{f.name[0]?.toUpperCase() ?? "?"}</span>
                  <div className="friend-body">
                    <div className="friend-name">{f.name}</div>
                    <div className="friend-sub mono">
                      {t.share.statLevel} {f.level} · <StreakIcon size="1em" /> {f.dailyStreak} · ⚔️ {f.wins}–{f.losses}
                    </div>
                  </div>
                  <button
                    className="friend-ttt"
                    title={lang === "ja" ? "○×で対戦" : "Tic-tac-toe"}
                    onClick={() => challengeFriendTtt(f.id)}
                    disabled={tttBusy}
                  >
                    ○✕
                  </button>
                  <button
                    className="friend-remove"
                    aria-label={lang === "ja" ? "削除" : "Remove"}
                    onClick={async () => {
                      await removeFriendAction(f.id);
                      refreshFriends();
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {friends.length === 0 && (
                <div className="friend-empty">
                  {lang === "ja" ? "まだフレンドがいません。" : "No friends yet, swap codes!"}
                </div>
              )}
            </div>

            {duels.length > 0 && (
              <div className="duel-history">
                <div className="duel-history-label">{lang === "ja" ? "対戦記録" : "Duels"}</div>
                {duels.slice(0, 6).map((d) => (
                  <div key={d.id} className="duel-row">
                    <span className="duel-vs">{d.opponentName}</span>
                    {d.status === "open" ? (
                      d.incoming ? (
                        <button className="duel-accept" onClick={() => acceptDuel(d)}>
                          ⚔️ {lang === "ja" ? `${d.fromScore}点に挑む` : `Beat ${d.fromScore}`}
                        </button>
                      ) : (
                        <span className="duel-waiting mono">
                          {lang === "ja" ? "待機中" : "Waiting"} · {d.fromScore}
                        </span>
                      )
                    ) : (
                      <span className={`duel-result${d.won ? " won" : d.won === false ? " lost" : ""}`}>
                        <span className="mono">
                          {d.incoming ? d.toScore : d.fromScore}–{d.incoming ? d.fromScore : d.toScore}
                        </span>{" "}
                        {d.won === null ? (lang === "ja" ? "引き分け" : "Tie") : d.won ? (lang === "ja" ? "勝ち" : "Won") : (lang === "ja" ? "負け" : "Lost")}
                      </span>
                    )}
                    {d.status === "done" && (
                      <button
                        className="duel-rematch"
                        title={lang === "ja" ? "リベンジ" : "Rematch"}
                        onClick={() => onRematch(d.opponentId, d.opponentName, d.level)}
                      >
                        ⟳ {lang === "ja" ? "リベンジ" : "Rematch"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {duelResult && (
        <>
          <div className="menu-overlay" onClick={() => setDuelResult(null)} />
          <div className="duel-result-card">
            <div className="duel-result-icon">{duelResult.won ? "🏆" : "🤝"}</div>
            <h3>
              {duelResult.won
                ? lang === "ja" ? "勝ちました！" : "You won!"
                : lang === "ja" ? "おしい！" : "So close!"}
            </h3>
            <p>
              {lang === "ja"
                ? `${duelResult.opponent} との対戦`
                : `Duel with ${duelResult.opponent}`}
            </p>
            <button className="btn btn-primary" onClick={() => setDuelResult(null)}>
              {t.practice.continueBtn}
            </button>
          </div>
        </>
      )}

      {hintOpen && currentTopic && (
        <>
          <div className="menu-overlay" onClick={() => setHintOpen(false)} />
          <div className="hint-sheet" role="dialog" aria-modal="true">
            <div className="hint-sheet-head">
              <span>💡 {currentTopic.icon} {lang === "ja" ? currentTopic.titleJa : currentTopic.title}</span>
              <button className="share-close" onClick={() => setHintOpen(false)} aria-label={t.share.close}>✕</button>
            </div>
            <div className="hint-sutra">{currentTopic.sutraSa}</div>
            <ol className="hint-steps">
              {(lang === "ja" ? currentTopic.stepsJa : currentTopic.steps).map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <button className="btn btn-primary hint-close-btn" onClick={() => setHintOpen(false)}>
              {t.practice.continueBtn}
            </button>
          </div>
        </>
      )}

      {shopOpen && (
        <>
          <div className="menu-overlay" onClick={() => setShopOpen(false)} />
          <div className="sheet-panel">
            <div className="sheet-panel-title sheet-title-stay">
              <span>🛍️ {lang === "ja" ? "ショップ" : "Shop"}</span>
              <span className="sheet-panel-count mono">
                💎 {gemBalance ?? "…"}
              </span>
              <button className="sheet-x" onClick={() => setShopOpen(false)} aria-label={t.share.close}>✕</button>
            </div>
            {shopNote && <div className="shop-note">{shopNote}</div>}
            <div className="shop-list">
              {SHOP_ITEMS.map((item) => {
                const held =
                  item.id === "hint" ? inventory?.hintTokens
                  : item.id === "fifty" ? inventory?.fiftyTokens
                  : item.id === "timeBoost" ? inventory?.timeBoosts
                  : inventory?.streakFreezes;
                const full = (held ?? 0) >= item.max;
                const poor = (gemBalance ?? 0) < item.cost;
                return (
                  <div key={item.id} className="shop-row">
                    <span className="shop-icon">{item.icon}</span>
                    <div className="shop-body">
                      <div className="shop-title">
                        {lang === "ja" ? item.titleJa : item.title}
                        {(held ?? 0) > 0 && <span className="shop-held mono">×{held}</span>}
                      </div>
                      <div className="shop-blurb">{lang === "ja" ? item.blurbJa : item.blurb}</div>
                    </div>
                    <button
                      className="shop-buy"
                      disabled={full || poor || shopBusy === item.id}
                      onClick={() => onBuy(item.id)}
                    >
                      {full ? (lang === "ja" ? "最大" : "Max") : `💎 ${item.cost}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {achievementsOpen && (
        <>
          <div className="menu-overlay" onClick={() => setAchievementsOpen(false)} />
          <div className="sheet-panel">
            <div className="sheet-panel-title sheet-title-stay">
              <span>🏅 {lang === "ja" ? "実績" : "Achievements"}</span>
              <span className="sheet-panel-count">{unlockedAchievements}/{ACHIEVEMENTS.length}</span>
              <button className="sheet-x" onClick={() => setAchievementsOpen(false)} aria-label={t.share.close}>✕</button>
            </div>
            <div className="achievements-panel">
              {ACHIEVEMENTS.map((a) => {
                const unlocked = a.isUnlocked(achievementCtx);
                return (
                  <div key={a.id} className={`badge-card${unlocked ? " unlocked" : " locked"}`}>
                    <span className="badge-icon">{unlocked ? a.icon : "🔒"}</span>
                    <div className="badge-text">
                      <div className="badge-title">{lang === "ja" ? a.titleJa : a.title}</div>
                      <div className="badge-desc">{lang === "ja" ? a.descJa : a.desc}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}


      {leaderboardOpen && (() => {
        const ja = lang === "ja";
        const lb = leaderboard;
        const me = lb?.me ?? null;
        const L = (tier: number) => rankLeague(tier);
        /* your own row says YOU, with your name small beside it */
        const youName = (name: string) => (
          <span className="leaderboard-name lb-you"><b>{ja ? "あなた" : "YOU"}</b><small>{name}</small></span>
        );
        const lname = (tier: number) => (ja ? `${L(tier).nameJa}リーグ` : `${L(tier).name} League`);
        /* a badge by the name for topics finished: 10, 15, 25, then all of them */
        const badge = (topics: number) => {
          const b = topicBadge(topics, TOPICS.length);
          return b && <span className="lb-badge" role="img" title={ja ? `${b.nameJa}：${b.at}トピック完了` : `${b.name}: ${b.at} topics done`} aria-label={ja ? b.nameJa : b.name}>{b.emoji}</span>;
        };
        /* what it takes to pass someone: more stages, or the same stages and more ⭐ */
        const gapTo = (o: { lessons: number; stars: number }) => {
          const g = o.lessons - (me?.lessons ?? 0);
          return g > 0
            ? (ja ? `ステージをあと ${g + 1} こ` : `${g + 1} more stage${g + 1 > 1 ? "s" : ""}`)
            : (ja ? `⭐をあと ${o.stars - (me?.stars ?? 0) + 1} こ` : `${o.stars - (me?.stars ?? 0) + 1} more ⭐`);
        };
        let next: React.ReactNode = null;
        if (me?.position && lb?.nextGate) {
          next = ja ? <>{gapTo(lb.nextGate)}で <LeagueBadge tier={me.league + 1} /> {lname(me.league + 1)}！</> : <>{gapTo(lb.nextGate)} to reach <LeagueBadge tier={me.league + 1} /> {lname(me.league + 1)}!</>;
        } else if (me?.position && lb?.above) {
          next = ja ? `${gapTo(lb.above)}で ${lb.above.name} さんをぬかせるよ！` : `${gapTo(lb.above)} to pass ${lb.above.name}!`;
        }
        /* someone just behind: the push to keep going */
        /* 👑: everyone who has finished every lesson */
        const crowned = new Set(lb?.crowns ?? []);
        const chase = me?.position && lb?.below && me.lessons - lb.below.lessons <= 1
          ? (ja ? `${lb.below.name} さんがすぐ後ろにいるよ！` : `${lb.below.name} is right behind you!`)
          : null;
        return (
          <>
            <div className="menu-overlay" onClick={() => setLeaderboardOpen(false)} />
            <div className="sheet-panel">
              <div className="sheet-panel-title sheet-title-stay">
                <span><UiIcon name="league" size="1.1em" /> {ja ? "リーグ" : "Leagues"}</span>
                {me?.position && <span className="sheet-panel-count">{ja ? `${me.position}位 / ${lb!.total}人` : `#${me.position} of ${lb!.total}`}</span>}
                <button className="sheet-x" onClick={() => setLeaderboardOpen(false)} aria-label={t.share.close}>✕</button>
              </div>
              <div className="lb-rule lb-rule-tight">
                <b>{ja ? "ステージをクリアして、上のリーグへ！ほかの人もすすむから、クリアしつづけよう。" : "Clear stages to climb. Others climb too, so keep going!"}</b>
                <span className="lb-tiers">
                  {[3, 2, 1, 0].map((t) => (
                    <span key={t} className="lb-tier">
                      <LeagueBadge tier={t} size="24px" />
                      <span className="lb-tier-txt">
                        <b>{ja ? L(t).nameJa : L(t).name}</b>
                        <small>{t === 3 ? (ja ? "上位2人" : "Top 2 players") : t === 2 ? (ja ? "次の4人" : "Next 4 players") : t === 1 ? (ja ? "次の5人" : "Next 5 players") : (ja ? "ほかのみんな" : "All other players")}</small>
                      </span>
                    </span>
                  ))}
                </span>
                <span className="lb-badges">
                  <span><i aria-hidden="true">👑</i> {ja ? "ぜんぶのレッスンをクリア" : "Every lesson cleared"}</span>
                  {topicBadges(TOPICS.length).slice().reverse().map((b) => (
                    <span key={b.at}><i aria-hidden="true">{b.emoji}</i> {ja ? `${b.at}トピック ${b.nameJa}` : `${b.at} topics ${b.name}`}</span>
                  ))}
                </span>
              </div>
              {lb && me && (
                <div className="lb-me" style={me.position ? { borderColor: L(me.league).color } : undefined}>
                  <div className="lb-me-top">
                    <span className="lb-me-pos">{me.position ? <><LeagueBadge tier={me.league} size="1em" /> {ja ? `${me.position}位` : `#${me.position}`}{crowned.has(me.userId) && <LeagueCrown ja={ja} />}</> : "-"}</span>
                    <span className="lb-me-stats">
                      <span><UiIcon name="learn" size="1em" /> <b className="mono">{me.lessons}</b><small> / {lb.lessonsTotal}</small></span>
                      <span><i className="lb-ico" aria-hidden="true">⭐</i><b className="mono">{me.stars}</b></span>
                    </span>
                  </div>
                  {me.position && <div className="lb-me-league" style={{ color: L(me.league).color }}>{ja ? `いまは ${lname(me.league)}` : `You're in the ${lname(me.league)}`}</div>}
                  <div className="lb-me-bar"><i style={{ width: `${(me.lessons / lb.lessonsTotal) * 100}%` }} /></div>
                  <div className="lb-me-next">
                    {!me.position
                      ? (ja ? "ステージを1つクリアすると、リーグに入れるよ！" : "Clear your first stage to join a league!")
                      : me.position === 1 ? (ja ? "いま1位！みんなが追いかけてくるよ。ステージをすすめよう" : "You're #1! Others are coming, keep clearing stages!")
                      : next}
                  </div>
                  {/* only in the Legend league (tier 3): everyone below should
                      focus on finishing topics, not on clearing misses */}
                  {me.position && me.league === 3 && (me.misses ?? 0) > 0 && (
                    <button className="lb-me-misses" onClick={() => { setLeaderboardOpen(false); startReview(); }}>
                      🩹 {ja
                        ? `まちがいなおしが ${me.misses}問あるよ`
                        : `${me.misses} misses to fix`}
                      <span aria-hidden="true">›</span>
                    </button>
                  )}
                  {chase && <div className="lb-me-chase">{chase}</div>}
                  <button className="btn btn-primary lb-go" onClick={() => { setLeaderboardOpen(false); goHome(); }}>
                    <UiIcon name="learn" size="1.1em" /> {ja ? "ステージをすすめる" : "Clear a stage"}
                  </button>
                </div>
              )}
              <div className="leaderboard-panel">
                {leaderboardLoading && (
                  <div className="skel-list" role="status" aria-label={ja ? "読み込み中" : "Loading"}>
                    {[72, 58, 66, 48, 61, 54].map((w, i) => (
                      <div key={i} className="leaderboard-row skel-row"><i className="skel skel-dot" /><i className="skel" style={{ width: `${w}%` }} /><i className="skel skel-end" /></div>
                    ))}
                  </div>
                )}
                {!leaderboardLoading && lb && !lb.top.length && <div className="leaderboard-loading">{ja ? "まだだれもいないよ。1番のりになろう！" : "Nobody yet, be the first!"}</div>}
                {!leaderboardLoading && lb?.top.filter((e) => e.league > 0).map((e, i, rows) => (
                  <Fragment key={e.userId}>
                    {(i === 0 || rows[i - 1].league !== e.league) && (
                      <div className="lb-league-head" style={{ color: L(e.league).color, borderColor: L(e.league).color }}>
                        <LeagueBadge tier={e.league} /><span>{lname(e.league)}</span>
                      </div>
                    )}
                    <div className={`leaderboard-row${e.userId === me?.userId ? " me" : ""}`}>
                      <span className={`leaderboard-rank${i < 3 ? ` top${i + 1}` : ""}`}>{i + 1}</span>
                      {crowned.has(e.userId) && <LeagueCrown ja={ja} />}
                      {e.userId === me?.userId ? youName(e.name) : <span className="leaderboard-name">{e.name}</span>}
                      {badge(e.topics)}
                      <span className="lb-lessons mono"><UiIcon name="learn" size="1em" /> {e.lessons}</span>
                      <span className="lb-stars mono"><i className="lb-ico" aria-hidden="true">⭐</i>{e.stars}</span>
                    </div>
                  </Fragment>
                ))}
                {!leaderboardLoading && me?.position && me.league > 0 && me.position > (lb?.top.filter((e) => e.league > 0).length ?? 0) && (
                  <div className="leaderboard-row me leaderboard-row-me-sep">
                    <span className="leaderboard-rank">{me.position}</span>
                    {youName(me.name)}
                    {badge(me.topics)}
                    <span className="lb-lessons mono"><UiIcon name="learn" size="1em" /> {me.lessons}</span>
                    <span className="lb-stars mono"><i className="lb-ico" aria-hidden="true">⭐</i>{me.stars}</span>
                  </div>
                )}
                {/* the bottom league: no list of names, just you and how many others */}
                {!leaderboardLoading && lb && (() => {
                  const rookies = lb.total - leagueCutoff(1, lb.total);
                  if (rookies <= 0) return null;
                  const meIn = !!me?.position && me.league === 0;
                  const others = rookies - (meIn ? 1 : 0);
                  return (
                    <>
                      <div className="lb-league-head" style={{ color: L(0).color, borderColor: L(0).color }}>
                        <LeagueBadge tier={0} /><span>{lname(0)}</span>
                      </div>
                      {meIn && me && (
                        <div className="leaderboard-row me">
                          <span className="leaderboard-rank">{me.position}</span>
                          {youName(me.name)}
                          <span className="lb-lessons mono"><UiIcon name="learn" size="1em" /> {me.lessons}</span>
                          <span className="lb-stars mono"><i className="lb-ico" aria-hidden="true">⭐</i>{me.stars}</span>
                        </div>
                      )}
                      {others > 0 && (
                        <div className="lb-league-rest">
                          {meIn
                            ? (ja ? `ほかの${L(0).nameJa}のみんな` : `and all the other ${L(0).name}s`)
                            : (ja ? `${L(0).nameJa}のみんな` : `all the ${L(0).name}s`)}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </>
        );
      })()}

      {toasts.map((t) => (
        <span key={t.id} className="reward-toast" style={{ left: t.x, top: t.y }}>
          {t.text}
        </span>
      ))}

      <main>
        {view === "home" && <FestiveBanner lang={lang} onDaily={openDailyTab} onGames={openGames} dailyDone={!!dailyStatus?.played} />}
        {/* One swipeable strip: sign up (guests), install the app (when it can
            be), and the quote card. Signed in and installed, it is the quote
            alone. */}
        {view === "home" && (
          <HomeBanner
            label={ja ? "お知らせ" : "Highlights"}
            slides={[
              ...(guest ? [{ key: "guest", node: (
                <div className="guest-banner">
                  <span className="guest-banner-dot" aria-hidden="true">●</span>
                  <div className="guest-banner-body">
                    <strong>{ja ? "おためしプレイ中" : "Playing as a guest"}</strong>
                    <span>{ja ? "このブラウザにだけ記録されます。アカウントを作ると、どの端末でも続きから遊べます。" : "Saved in this browser only. Make an account to keep it on any device."}</span>
                  </div>
                  <a className="guest-banner-cta" href="/signup?from=%2F">{ja ? "保存" : "Save"}</a>
                </div>
              ) }] : []),
              ...(installBanner ? [{ key: "install", node: (
                <div className="install-banner">
                  <span className="install-banner-ico" aria-hidden="true">📲</span>
                  <div className="install-banner-body">
                    <strong>{ja ? "アプリにすると、もっと楽しい！" : "It\u2019s even better as an app!"}</strong>
                    <span>{ja ? "ホーム画面から1タップ。お知らせもとどくよ。" : "One tap from your Home Screen, with reminders when you want them."}</span>
                  </div>
                  <button className="install-banner-cta" onClick={() => { if (canInstall) void onInstall(); else setPushAsk("ios"); }}>{ja ? "入れる" : "Install"}</button>
                  <button className="install-banner-x" aria-label={ja ? "閉じる" : "Dismiss"} onClick={hideInstallBanner}>✕</button>
                </div>
              ) }] : []),
              ...(quote ? [{ key: "quote", node: (
                <div className="quote-banner" aria-label={ja ? "今日の名言" : "Quote of the day"}>
                  <span className="quote-banner-who" aria-hidden="true"><Buddy skinId={skin.skinId} mood="happy" animated={false} /></span>
                  <span key={quote.text} className="quote-banner-body">
                    <span className="quote-banner-text">{quoteText(quote, ja)}</span>
                    {quoteBy(quote, ja) && <em>{quoteBy(quote, ja)}</em>}
                  </span>
                </div>
              ) }] : []),
            ]}
          />
        )}
        {view === "home" && (
          <HomeView
            focusTopic={homeFocus}
            guest={guest}
            guestTopicLimit={guest ? GUEST_TOPICS : Infinity}
            progress={progress}
            li={li}
            tree={tree}
            treeThirsty={treeThirsty}
            onOpenTree={() => setTreeOpen(true)}
            dailyStreak={dailyStreak}
            dailyWinners={guest ? null : dailyWinners}
            onOpenDaily={guest ? undefined : openDailyTab}
            onOpenTopic={openTopic}
            onOpenBlitz={openBlitzPicker}
            onOpenTricks={openMagic}
            onContinue={continueStage}
            onShare={openShare}
            reviewCount={reviewCount}
            reviewStats={reviewStats}

            onOpenShop={() => { setShopOpen(true); refreshShop(); }}
            onStartReview={startReview}
            gemBalance={gemBalance}
            openDuels={openDuels}
            liveComps={liveComps}
            onEnterComp={beginCompetition}
            assignment={assignment}
            assignedTopic={assignedTopic}
            onOpenFriends={openFriends}
            onAcceptDuel={acceptDuel}
            onOpenClasses={classesEnabled && lang === "ja" ? () => setClassesFrom("home") : undefined}
            lang={lang}
            t={t}
          />
        )}

        {view === "topic" && currentTopic && (
          <TopicView topic={currentTopic} lang={lang} t={t}
            canEdit={isAdmin && !guest} override={ovr[currentTopic.id]} onSave={saveOverride}
            onOpenClasses={classesEnabled && lang === "ja" ? () => setClassesFrom(`lesson:${currentTopic.id}`) : undefined} />
        )}

        {view === "stagemap" && currentTopic && (
          <StageMapView topic={currentTopic} progress={progress} onPlay={startStage} lang={lang} t={t} />
        )}

        {view === "practice" && currentTopic && curProblem && (
          <PracticeView
            topic={currentTopic}
            lang={lang}
            t={t}
            stageN={curStage.n}
            qIndex={curStage.qIndex}
            correct={curStage.correct}
            problem={curProblem}
            mode={curMode}
            tileOptions={tileOptions}
            curSelection={curSelection}
            tfShown={tfShown}
            tfText={tfText}
            checkEnabled={checkEnabled}
            marks={stageMarks}
            shakeQuestion={shakeQuestion}
            wrongFlash={wrongFlash}
            shakeTile={shakeTile}
            streakPop={streakPop}
            feedbackOk={feedback ? feedback.ok : null}
            eliminated={eliminated}
            timerKey={timerKey}
            timerMs={timerMs}
            timerPaused={!!feedback || hintOpen}
            runs={runs}
            runReady={runReady}
            swingAnim={swingAnim}
            onAddRun={addRun}
            isBoss={isBoss}
            comboStreak={comboStreak}
            skinId={skin.skinId}
            typeInputRef={typeInputRef}
            practiceCardRef={practiceCardRef}
            onSelect={submitSelection}
            onInputChange={(v) => setCheckEnabled(v.trim() !== "")}
            onCheck={checkPractice}
          />
        )}

        {view === "arena" && (sprintRef.current || sprintOver) && (
          <div className="sprint-bar">
            {sprintOver ? (
              <div className="match-done sprint-done">
                <div className="match-done-title">{sprintOver.best ? (lang === "ja" ? "最速記録！" : "Fastest yet!") : (lang === "ja" ? "スプリント完走！" : "Sprint complete!")}</div>
                <div className="match-done-line mono"><RollUp to={sprintOver.secs} />{lang === "ja" ? " 秒" : "s"} · {SPRINT_LEN} {lang === "ja" ? "問" : "puzzles"}</div>
                <button className="btn btn-primary match-again" onClick={startSprint}>{lang === "ja" ? "もう一回" : "Again"}</button>
              </div>
            ) : (
              <>
                <span className="sprint-tag">⏱ {lang === "ja" ? "スプリント" : "SPRINT"}</span>
                <span className="sprint-progress mono">{sprintAt + 1} / {SPRINT_LEN}</span>
                {sprintBest > 0 && <span className="sprint-best mono">{lang === "ja" ? "最速" : "best"} {sprintBest}s</span>}
              </>
            )}
          </div>
        )}
        {view === "arena" && (
          <ArenaView
            t={t}
            puzIdx={puzIdx}
            glyphs={glyphs}
            tray={tray}
            selection={selection}
            hintPair={hintPair}
            moveCount={moveCount}
            elapsed={puzzleElapsed}
            bestMoves={progress.arena.bestMoves[PUZZLES[puzIdx].id]}
            solvedMap={progress.arena.solved}
            solvedNow={boardLocked}
            status={puzzleStatus}
            svgRef={puzzleSvgRef}
            onSlotClick={onSlotClick}
          />
        )}

        {view === "ttt" && (
          <section className="view active">
            {!tttMode && (
              <div className="ttt-setup">
                <div className="ttt-levels">
                  {([1, 2, 3] as TTTLevel[]).map((lv) => (
                    <button key={lv} className={`ttt-level${tttLevel === lv ? " on" : ""}`} onClick={() => setTttLevel(lv)}>
                      <span className="ttt-level-n">Lv.{lv}</span>
                      <span className="ttt-level-t">{lv === 1 ? (lang === "ja" ? "ふつうの○×" : "Classic") : lv === 2 ? (lang === "ja" ? "計算して取る" : "Solve to claim") : (lang === "ja" ? "インド式で取る" : "Vedic tricks")}</span>
                      <span className="ttt-level-s">⏱ {tttTurnSeconds(lv)}s</span>
                    </button>
                  ))}
                </div>
                <p className="match-hint">
                  {tttLevel === 1
                    ? (lang === "ja" ? "マスをタップして3つ並べよう。" : "Tap a square. Three in a row wins.")
                    : (lang === "ja" ? `マスの計算に正解すると取れる。まちがえたら相手の番。1手 ${tttTurnSeconds(tttLevel)} 秒。` : `Answer the square's sum to claim it. Miss, and the turn passes. ${tttTurnSeconds(tttLevel)}s a move.`)}
                </p>
                <div className="ttt-modes">
                  <button className="ttt-mode" onClick={() => startTttLocal("local")}><span className="ttt-mode-i">👥</span><span>{lang === "ja" ? "ふたりで（交代）" : "Two players, one phone"}</span></button>
                  <button className="ttt-mode" onClick={() => startTttLocal("cpu")}><span className="ttt-mode-i">🤖</span><span>{lang === "ja" ? "コンピューターと" : "Play the computer"}</span></button>
                  <button className={`ttt-mode${guest ? " locked" : ""}`} onClick={startTttOnline} disabled={tttBusy}><span className="ttt-mode-i">🌐</span><span>{lang === "ja" ? "オンラインで友だちと" : "Online with a friend"}</span>{guest && <span className="game-card-lock">🔒</span>}</button>
                </div>
                <div className="ttt-join">
                  <input className="friend-add-input mono" value={tttJoinCode} onChange={(e) => setTttJoinCode(normaliseRoomCode(e.target.value))} placeholder={lang === "ja" ? "部屋コード" : "Room code"} maxLength={4} />
                  <button className="friend-add-btn" onClick={() => joinTttOnline(tttJoinCode)} disabled={tttJoinCode.length !== 4 || tttBusy}>{lang === "ja" ? "参加" : "Join"}</button>
                </div>
                {tttNote && <div className="friend-note">{tttNote}</div>}
              </div>
            )}

            {tttMode && ttt && (
              <>
                <div className="ttt-top">
                  <div className={`ttt-player x${ttt.turn === "X" && !ttt.winner ? " turn" : ""}`}>
                    {ttt.turn === "X" && !ttt.winner && (tttMode !== "online" || !!tttRoom?.guestName) && (
                      <TurnClock key={`x${ttt.turnAt}`} since={ttt.turnAt - (tttMode === "online" ? tttSkew : 0)} seconds={tttTurnSeconds(ttt.level)} onExpire={tttTimeUp} />
                    )}
                    <span className="ttt-glyph">✕</span>
                    <span>{tttMode === "online" ? tttRoom?.hostName : tttMode === "cpu" ? (lang === "ja" ? "あなた" : "You") : (lang === "ja" ? "プレイヤー X" : "Player X")}</span>
                    <span className="mono ttt-score">{tttScore.X}</span>
                  </div>
                  <div className="ttt-vs">Lv.{ttt.level}</div>
                  <div className={`ttt-player o${ttt.turn === "O" && !ttt.winner ? " turn" : ""}`}>
                    {ttt.turn === "O" && !ttt.winner && (tttMode !== "online" || !!tttRoom?.guestName) && (
                      <TurnClock key={`o${ttt.turnAt}`} since={ttt.turnAt - (tttMode === "online" ? tttSkew : 0)} seconds={tttTurnSeconds(ttt.level)} onExpire={tttTimeUp} />
                    )}
                    <span className="ttt-glyph">○</span>
                    <span>{tttMode === "online" ? (tttRoom?.guestName ?? (lang === "ja" ? "待っています…" : "waiting…")) : tttMode === "cpu" ? "CPU" : (lang === "ja" ? "プレイヤー O" : "Player O")}</span>
                    <span className="mono ttt-score">{tttScore.O}</span>
                  </div>
                </div>

                {tttMode === "online" && tttRoom && !tttRoom.guestName && (
                  <div className="ttt-room">
                    <div className="ttt-room-label">{lang === "ja" ? "部屋コード" : "Room code"}</div>
                    <div className="ttt-room-code mono">{tttRoom.code}</div>
                    <button className="btn btn-primary" onClick={shareTttRoom}>🔗 {lang === "ja" ? "リンクを送る" : "Send the link"}</button>
                    <div className="ttt-room-hint">{lang === "ja" ? "友だちが参加すると始まります。" : "Starts when your friend joins."}</div>
                  </div>
                )}

                <div className={`ttt-board${tttMyTurn ? "" : " wait"}`} style={boardFitStyle(ttt.cells.map((c) => c.prompt))}>
                  {ttt.cells.map((c, i) => {
                    const win = ttt.line?.includes(i);
                    return (
                      <button key={i} className={`ttt-cell fit-tile${c.owner ? " " + c.owner.toLowerCase() : ""}${win ? " win" : ""}${tttSel === i ? " sel" : ""}`} onClick={() => tttTap(i)} disabled={!!c.owner || !tttMyTurn}>
                        {c.owner ? <span className="ttt-mark">{c.owner === "X" ? "✕" : "○"}</span> : <span className="ttt-sum fit-text mono">{c.prompt}</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="ttt-status">
                  {ttt.winner === "draw" ? (lang === "ja" ? "ひきわけ！" : "Draw!")
                    : ttt.winner ? (tttMode === "local" ? (lang === "ja" ? `${ttt.winner} の勝ち！` : `${ttt.winner} wins!`) : ttt.winner === tttMe ? (lang === "ja" ? "勝ち！🎉" : "You win! 🎉") : (lang === "ja" ? "まけた…" : "You lost"))
                    : tttMode === "online" && !tttRoom?.guestName ? "" : tttMyTurn ? (lang === "ja" ? "あなたの番" : "Your turn") : (lang === "ja" ? "相手の番…" : "Their turn…")}
                </div>
                {tttNote && <div className="friend-note">{tttNote}</div>}

                <div className="ttt-actions">
                  {ttt.winner && <button className="btn btn-primary" onClick={tttRematch}>{lang === "ja" ? "もう一回" : "Rematch"}</button>}
                  <button className="btn btn-ghost" onClick={openTtt}>{lang === "ja" ? "モードをえらぶ" : "Change mode"}</button>
                </div>

                {tttSel !== null && ttt.cells[tttSel] && !ttt.cells[tttSel].owner && (
                  <>
                    <div className="menu-overlay" onClick={() => setTttSel(null)} />
                    <div className="hint-sheet ttt-sheet" role="dialog" aria-modal="true">
                      <div className="quick-prompt mono">{ttt.cells[tttSel].prompt} = ?</div>
                      <div className="quick-options n3">
                        {ttt.cells[tttSel].options.map((o) => (
                          <button key={o} className="quick-opt" onClick={() => tttCommit(tttSel, o)}><span className="mono">{o.toLocaleString("en-IN")}</span></button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </>
            )}
          </section>
        )}

        {view === "quick" && quickRound && (() => {
          const g = quickGame(quickId)!;
          return (
            <section className="view active">
              <div className="match-head">
                <div className="match-stat"><span className="match-stat-k">{lang === "ja" ? "連続正解" : "Streak"}</span><span className="match-stat-v mono">{quickStreak}</span></div>
                <div className="match-stat"><span className="match-stat-k">{lang === "ja" ? "自己ベスト" : "Best"}</span><span className="match-stat-v mono">{quickBest}</span></div>
              </div>
              <p className="match-hint">{lang === "ja" ? g.hintJa : g.hintEn}</p>
              {!quickOver && (
                <>
                  <div className="quick-prompt mono">{quickRound.prompt}</div>
                  <div className={`quick-options n${quickRound.options.length}`}>
                    {quickRound.options.map((o, i) => {
                      const picked = quickPick === i;
                      const isAns = i === quickRound.answer;
                      const cls = quickPick === null ? "" : picked ? (isAns ? " right" : " wrong") : isAns ? " reveal" : " dim";
                      return (
                        <button key={i} className={`quick-opt${cls}`} onClick={() => onQuickPick(i)} disabled={quickPick !== null}>
                          <span className="mono">{o}</span>
                        </button>
                      );
                    })}
                  </div>
                  {/* The trick, shown once you have answered — this is the part
                      that makes it a Vedic Math game and not a quiz. */}
                  <div className={`quick-note${quickPick !== null ? " show" : ""}`} aria-live="polite">
                    {quickPick !== null ? (lang === "ja" ? quickRound.noteJa : quickRound.noteEn) : "\u00a0"}
                  </div>
                  {/* the demo plays by itself only the first few times; here it can be opened again */}
                  <button className="how-again" onClick={() => setGameDemo({ id: g.id, go: () => {}, replay: true })}>
                    <span aria-hidden="true">❔</span> {lang === "ja" ? "あそびかた" : "How to play"}
                  </button>
                </>
              )}
              {quickOver && (
                <div className="match-done">
                  <div className="match-done-title">{quickOver.best && quickOver.streak > 0 ? (lang === "ja" ? "自己ベスト更新！" : "New best!") : (lang === "ja" ? "おしまい！" : "Run over")}</div>
                  <div className="match-done-line mono">{lang === "ja" ? "連続正解" : "streak"} <RollUp to={quickOver.streak} /></div>
                  <button className="btn btn-primary match-again" onClick={() => startQuick(quickId)}>{lang === "ja" ? "もう一回" : "Play again"}</button>
                </div>
              )}
            </section>
          );
        })()}

        {view === "memory" && (
          <section className="view active">
            <div className="match-head">
              <div className="match-stat"><span className="match-stat-k">{lang === "ja" ? "めくった回数" : "Turns"}</span><span className="match-stat-v mono">{memTurns}</span></div>
              <div className="match-stat"><span className="match-stat-k">{lang === "ja" ? "最少回数" : "Fewest"}</span><span className="match-stat-v mono">{memBest || "-"}</span></div>
            </div>
            <p className="match-hint">{lang === "ja" ? "式と答えのペアを覚えて当てよう！" : "Remember where the pairs are."}</p>
            <div className="match-grid" style={boardFitStyle(memTiles.map((t) => t.text))}>
              {memTiles.map((t) => {
                const done = memDone.includes(t.id);
                const up = memUp.includes(t.id);
                return (
                  <button
                    key={t.id}
                    className={`match-tile mem-tile fit-tile${up || done ? " up" : ""}${t.kind === "ans" && (up || done) ? " ans" : ""}${done ? " cleared" : ""}`}
                    onClick={() => onMemTap(t)}
                    disabled={done}
                    aria-label={up || done ? t.text : lang === "ja" ? "ふせてあるカード" : "face-down card"}
                  >
                    <span className="mono fit-text">{up || done ? t.text : "?"}</span>
                  </button>
                );
              })}
            </div>
            {memOver && (
              <div className="match-done">
                <div className="match-done-title">{memOver.best ? (lang === "ja" ? "最少記録！" : "Fewest yet!") : (lang === "ja" ? "クリア！" : "Cleared!")}</div>
                <div className="match-done-line mono"><RollUp to={memOver.turns} /> {lang === "ja" ? "回でクリア" : "turns"}</div>
                <button className="btn btn-primary match-again" onClick={() => startMemory()}>{lang === "ja" ? "もう一回" : "Play again"}</button>
              </div>
            )}
          </section>
        )}

        {view === "train" && (
          <section className="view active train-view">
            <p className="games-lede">
              {lang === "ja"
                ? "ここは忍者の道場。毎日ちょっとずつ修行して、はやく、かしこく、ひらめこう！"
                : "Welcome to the ninja dojo. Train a little every day to get quicker, sharper and full of tricks!"}
            </p>
            <button className="ttt-card train-card train-speed" onClick={trainGo(openBlitzPicker)}>
              <span className="train-art" aria-hidden="true"><UiIcon name="speed" size="46px" /></span>
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "スピードクイズ" : "Speed Quiz"}</span>
                <span className="ttt-card-sub">{lang === "ja" ? "時間内に何問とける？暗算のスピードをきたえよう。" : "How many can you solve before the clock runs out? Build your mental speed."}</span>
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button className="ttt-card train-card train-magic" onClick={trainGo(openMagic)}>
              <span className="train-art" aria-hidden="true"><UiIcon name="magic" size="46px" /></span>
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "マジック" : "Magic Tricks"}</span>
                <span className="ttt-card-sub">{lang === "ja" ? "友だちをびっくりさせる、数のマジックをおぼえよう。" : "Learn number tricks that will amaze your friends."}</span>
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button className="ttt-card train-card train-dojo" onClick={trainGo(openDojo)}>
              <span className="train-art" aria-hidden="true"><UiIcon name="sticks" size="46px" /></span>
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "マッチ棒パズル" : "Matchstick Puzzles"}</span>
                <span className="ttt-card-sub">{lang === "ja" ? "マッチ棒を1本動かして、式を正しくしよう。" : "Move one matchstick to make the sum right."}</span>
                {solvedCount > 0 && <span className="feature-best mono">{lang === "ja" ? `${solvedCount}問クリア` : `${solvedCount} solved`}</span>}
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button className="train-invite" onClick={() => { setInvite({}); track("invite_open", { from: "train" }); }}>
              <span className="train-invite-ico" aria-hidden="true">🎁</span>
              <span className="train-invite-body">
                <strong>{lang === "ja" ? "友だちをさそおう！" : "Invite a friend!"}</strong>
                <span>{lang === "ja" ? "いっしょに修行して、リーグで競争しよう。" : "Train together and race each other up the leagues."}</span>
              </span>
              <span className="train-invite-cta">{lang === "ja" ? "さそう" : "Invite"}</span>
            </button>
          </section>
        )}
        {view === "games" && (
          <section className="view active games-view">
            {/* a friend's room code: the first thing on Play, in the page (not
                floating over the games) */}
          {roomBar}
        
            <p className="games-lede">
              {lang === "ja"
                ? "時間と競って、友だちとバトル。町いちばんのひらめき王をめざそう！"
                : "Race the clock, battle your friends and prove you're the sharpest mind in the town!"}
            </p>
            {/* the list is long: four chips narrow it to one kind of game */}
            <div className="game-filters" role="group" aria-label={lang === "ja" ? "ゲームのしゅるい" : "Kind of game"}>
              {GAME_FILTERS.map((f) => (
                <button key={f.id} className={`game-filter${gameFilter === f.id ? " on" : ""}`} aria-pressed={gameFilter === f.id}
                  onClick={() => { setGameFilter(f.id); sound.click(); track("game_filter", { kind: f.id }); }}>
                  {f.icon && <span aria-hidden="true">{f.icon}</span>}{lang === "ja" ? f.ja : f.en}
                </button>
              ))}
            </div>
            <button hidden={!gf("puzzle")} className="ttt-card crossmath-feature" onClick={shelf(() => setView("crossmath"), "crossmath")}>
              <CardArt id="crossmath" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "クロス計算" : "Cross Math"}<span className="feature-new">NEW</span></span>
                <span className="ttt-card-sub">{lang === "ja" ? "たて・よこの式がぜんぶ合うように、数字をマスに入れよう。22種類の形！" : "Fill the squares so every row and column equation works. 22 puzzle shapes!"}</span>
                {(gameBests.crossmath ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "ベスト" : "Best"} Lv.{gameBests.crossmath}</span>}
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("friends action")} className="ttt-card party-feature" onClick={() => { gameFromHomeRef.current = false; setView("party"); }}>
              <CardArt id="party" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "みんなであそぶ" : "Multiplayer games"}<span className="feature-new">NEW</span></span>
                <span className="ttt-card-sub">{lang === "ja" ? "ねらいうち計算・金庫やぶり・計算ナワバリ・スートラタワー・つなひき・早押しクイズ・計算ビンゴほか。ひとりでも、友だちやクラス（最大50人）でも！" : "Target Hunt, Vault Crackers, Turf War, Sutra Tower, Tug of War, Buzzer Quiz, Math Bingo and more. Play solo, or with friends and classes (up to 50)!"}</span>
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("puzzle")} className="ttt-card slide-feature" onClick={shelf(() => setView("slide"), "slide")}>
              <CardArt id="slide" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "スライドブロック" : "Slide Blocks"}<span className="feature-new">NEW</span></span>
                <span className="ttt-card-sub">{lang === "ja" ? "木のブロックをすべらせて、数字をならべたり絵を作ったり！" : "Slide the wooden blocks to order the numbers or make the picture!"}</span>
                {(gameBests.slide ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? `${gameBests.slide}問クリア` : `${gameBests.slide} solved`}</span>}
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("friends action")} className={`ttt-card race-feature${isUnlocked("race") ? "" : " prog-locked"}`} onClick={shelf(() => setView("race"), "race")}>
              <CardArt id="race" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "計算レース" : "Math Race"}</span>
                <span className="ttt-card-sub">{lang === "ja" ? "正解でダッシュ！4つのレベル、ライバルはどんどん速くなる。" : "Every right answer is a dash. 4 levels of faster rivals!"}</span>
                {(gameBests.race ?? 0) > 0 && <span className="feature-best mono">🏆 Lv.{gameBests.race} {lang === "ja" ? "クリア" : "cleared"}</span>}
              </span>
              {!isUnlocked("race") && <span className="prog-lock-chip">🔒 {lang === "ja" ? `あと${gamesToUnlock("race")}回クリアで解放` : `Finish ${gamesToUnlock("race")} more to unlock`}</span>}
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("action")} className={`ttt-card sushi-feature${isUnlocked("sushi") ? "" : " prog-locked"}`} onClick={shelf(() => setView("sushi"), "sushi")}>
              <CardArt id="sushi" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "おすし屋さん" : "Sushi Shop"}<ArcadeMarks id="sushi" /></span>
                <span className="ttt-card-sub">{lang === "ja" ? "回転寿司のお会計！お皿の合計を計算しよう。" : "Run a conveyor-belt sushi bar. Total the plates fast!"}</span>
                {(gameBests.sushi ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "売上ベスト" : "Best day"} ¥{gameBests.sushi.toLocaleString("en-US")}</span>}
              </span>
              {!isUnlocked("sushi") && <span className="prog-lock-chip">🔒 {lang === "ja" ? `あと${gamesToUnlock("sushi")}回クリアで解放` : `Finish ${gamesToUnlock("sushi")} more to unlock`}</span>}
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("action")} className={`ttt-card castle-feature${isUnlocked("castle") ? "" : " prog-locked"}`} onClick={shelf(() => setView("castle"), "castle")}>
              <CardArt id="castle" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "お城をまもれ！" : "Castle Defense"}<ArcadeMarks id="castle" /></span>
                <span className="ttt-card-sub">{lang === "ja" ? "答えて矢をうて！モンスターからお城をまもろう。" : "Answer to fire arrows. Hold off the monster waves!"}</span>
                {(gameBests.castle ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "ベスト" : "Best"} {gameBests.castle}</span>}
              </span>
              {!isUnlocked("castle") && <span className="prog-lock-chip">🔒 {lang === "ja" ? `あと${gamesToUnlock("castle")}回クリアで解放` : `Finish ${gamesToUnlock("castle")} more to unlock`}</span>}
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("action")} className={`ttt-card rhythm-feature${isUnlocked("rhythm") ? "" : " prog-locked"}`} onClick={shelf(() => setView("rhythm"), "rhythm")}>
              <CardArt id="rhythm" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "リズムタップ" : "Rhythm Tap"}<ArcadeMarks id="rhythm" /></span>
                <span className="ttt-card-sub">{lang === "ja" ? "音楽にあわせて答えをタップ！" : "Tap the answers to the beat of the music!"}</span>
                {(gameBests.rhythm ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "ベスト" : "Best"} {gameBests.rhythm}</span>}
              </span>
              {!isUnlocked("rhythm") && <span className="prog-lock-chip">🔒 {lang === "ja" ? `あと${gamesToUnlock("rhythm")}回クリアで解放` : `Finish ${gamesToUnlock("rhythm")} more to unlock`}</span>}
              <span className="game-card-go">›</span>
            </button>
            {/* One board a day, the same for everyone — the bit worth telling
                a friend about. */}
            {/* Kept at the top: the one game that is as good with a friend as alone. */}
            <button hidden={!gf("friends puzzle")} className="ttt-card" onClick={openTtt}>
              <CardArt id="ttt" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "計算○×ゲーム" : "Math Tic-Tac-Toe"}</span>
                <span className="ttt-card-sub">{lang === "ja" ? "ひとりでも、友だちとも。Lv.1 はふつうの○×。" : "Solo, vs CPU, or a friend online. Lv.1 is the classic."}</span>
              </span>
              <span className="game-card-go">›</span>
            </button>

            {/* The two action games sit up top with the tic-tac-toe card —
                they are the ones that feel most like a real game. */}

            <button hidden={!gf("puzzle")} className="daily-game" onClick={startDailyGame}>
              <CardArt id={dailyGameId(todayKey()) === "memory" ? "memory" : "match"} />
              <span className="daily-game-tag">{lang === "ja" ? "今日のゲーム" : "GAME OF THE DAY"}</span>
              <span className="daily-game-name">
                {dailyGameId(todayKey()) === "memory"
                  ? (lang === "ja" ? "🎴 神経衰弱" : "🎴 Memory Pairs")
                  : (lang === "ja" ? "🃏 ナンバーマッチ" : "🃏 Number Match")}
              </span>
              <span className="daily-game-sub">
                {dailyGameDone !== null
                  ? lang === "ja"
                    ? `今日の記録 ${dailyGameDone}・もう一度あそぶ`
                    : `Today: ${dailyGameDone}, play it again`
                  : lang === "ja"
                    ? "みんな同じ問題。毎日0時に変わります。"
                    : "Everyone gets this same board today."}
              </span>
            </button>

            <div className="games-grid" hidden={!GAMES.some((g) => gf(GAME_KIND[g.id] ?? "action"))}>
              {GAMES.filter((g) => gf(GAME_KIND[g.id] ?? "action")).map((g) => (
                <button key={g.id} className={`game-card${gameLocked(g.id) ? " locked" : ""}${!gameLocked(g.id) && !isUnlocked(g.id) ? " prog-locked" : ""}`} onClick={g.start} style={{ ["--g" as string]: g.tint }}>
                  <CardArt id={g.id} />
                  <span className="game-card-body">
                    <span className="game-card-name">{lang === "ja" ? g.nameJa : g.name}{g.id === "konbini" && <ArcadeMarks id="konbini" />}</span>
                    <span className="game-card-blurb">{lang === "ja" ? g.blurbJa : g.blurb}</span>
                    {/* the record sits under the text, so the row never runs out of room on a phone */}
                    {g.best > 0 && !gameLocked(g.id) && (
                      <span className="game-card-best mono">
                        {lang === "ja" ? "ベスト" : "best"} {g.best}
                      </span>
                    )}
                  </span>
                  {gameLocked(g.id) && <span className="game-card-lock" aria-label="locked"><UiIcon name="lock" size="20px" /></span>}
                  {!gameLocked(g.id) && !isUnlocked(g.id) && <span className="prog-lock-chip">🔒 {lang === "ja" ? `あと${gamesToUnlock(g.id)}回` : `${gamesToUnlock(g.id)} to go`}</span>}
                  <span className="game-card-go">›</span>
                </button>
              ))}
            </div>
            <button hidden={!gf("action")} className={`ttt-card space-feature${isUnlocked("space") ? "" : " prog-locked"}`} onClick={shelf(() => setView("space"), "space")}>
              <CardArt id="space" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "スペースシューター" : "Space Blaster"}<ArcadeMarks id="space" /></span>
                <span className="ttt-card-sub">{lang === "ja" ? "答えのいん石をレーザーでうちおとせ！UFOもやってくるぞ。" : "Blast the number rock with the answer. Watch out for the UFO!"}</span>
                {(gameBests.space ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "ベスト" : "Best"} {gameBests.space}</span>}
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("action")} className={`ttt-card river-feature${isUnlocked("river") ? "" : " prog-locked"}`} onClick={shelf(() => setView("river"), "river")}>
              <CardArt id="river" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "かえるジャンプ" : "River Hop"}<ArcadeMarks id="river" /></span>
                <span className="ttt-card-sub">{lang === "ja" ? "答えのハスの葉にジャンプして、川をわたろう！" : "Hop on the lily pad with the answer and cross the river!"}</span>
                {(gameBests.river ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "ベスト" : "Best"} {gameBests.river}</span>}
              </span>
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("action")} className={`ttt-card ninja-feature${isUnlocked("ninja") ? "" : " prog-locked"}`} onClick={shelf(() => setView("ninja"), "ninja")}>
              <CardArt id="ninja" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "忍者スライス" : "Ninja Slice"}<ArcadeMarks id="ninja" /></span>
                <span className="ttt-card-sub">{lang === "ja" ? "答えのフルーツをスワイプで切れ！ばくだん注意。" : "Swipe to slice the fruit with the answer. Mind the bombs!"}</span>
                {(gameBests.ninja ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "ベスト" : "Best"} {gameBests.ninja}</span>}
              </span>
              {!isUnlocked("ninja") && <span className="prog-lock-chip">🔒 {lang === "ja" ? `あと${gamesToUnlock("ninja")}回クリアで解放` : `Finish ${gamesToUnlock("ninja")} more to unlock`}</span>}
              <span className="game-card-go">›</span>
            </button>
            <button hidden={!gf("action")} className={`ttt-card run-feature${isUnlocked("runner") ? "" : " prog-locked"}`} onClick={shelf(() => setView("runner"), "runner")}>
              <CardArt id="runner" />
              <span className="ttt-card-body">
                <span className="ttt-card-name">{lang === "ja" ? "計算ランナー" : "Math Runner"}<ArcadeMarks id="runner" /></span>
                <span className="ttt-card-sub">{lang === "ja" ? "答えをタップしてジャンプ！どこまで走れるかな？" : "Answer to jump the rocks and logs. How far can you run?"}</span>
                {(gameBests.runner ?? 0) > 0 && <span className="feature-best mono">{lang === "ja" ? "ベスト" : "Best"} {gameBests.runner}</span>}
              </span>
              {!isUnlocked("runner") && <span className="prog-lock-chip">🔒 {lang === "ja" ? `あと${gamesToUnlock("runner")}回クリアで解放` : `Finish ${gamesToUnlock("runner")} more to unlock`}</span>}
              <span className="game-card-go">›</span>
            </button>
            <div className="games-more">
              {lang === "ja" ? "新しいゲームを準備中！" : "More games on the way."}
            </div>
          </section>
        )}

        {view === "runner" && (
          <section className="view active">
            <RunnerGame lang={lang} sound={sound} celebrate={() => confetti.burstCenter(60, 0.35)} />
          </section>
        )}
        {view === "space" && (
          <section className="view active">
            <SpaceBlaster lang={lang} sound={sound} celebrate={() => confetti.burstCenter(80, 0.35)} onFriends={() => { setPartyFirst("space"); setView("party"); }} />
          </section>
        )}
        {view === "river" && (
          <section className="view active">
            <RiverHop lang={lang} sound={sound} celebrate={() => confetti.burstCenter(80, 0.35)} onFriends={() => { setPartyFirst("river"); setView("party"); }} />
          </section>
        )}
        {view === "ninja" && (
          <section className="view active">
            <NinjaSlice lang={lang} sound={sound} celebrate={() => confetti.burstCenter(80, 0.35)} />
          </section>
        )}
        {view === "rhythm" && (
          <section className="view active">
            <RhythmTap lang={lang} sound={sound} celebrate={() => confetti.burstCenter(80, 0.35)} />
          </section>
        )}
        {view === "konbini" && (
          <section className="view active">
            <KonbiniCashier lang={lang} sound={sound} celebrate={() => confetti.burstCenter(70, 0.35)} />
          </section>
        )}
        {view === "crossword" && (
          <section className="view active">
            <NumberCrossword lang={lang} sound={sound} celebrate={() => confetti.burstCenter(70, 0.35)} />
          </section>
        )}
        {view === "crossmath" && (
          <section className="view active">
            <CrossMath lang={lang} sound={sound} celebrate={() => confetti.burstCenter(70, 0.35)} />
          </section>
        )}
        {view === "slide" && (
          <section className="view active">
            <SlideBlocks lang={lang} sound={sound} celebrate={() => confetti.burstCenter(80, 0.35)} />
          </section>
        )}
        {view === "sushi" && (
          <section className="view active">
            <SushiShop lang={lang} sound={sound} celebrate={() => confetti.burstCenter(70, 0.35)} />
          </section>
        )}
        {view === "castle" && (
          <section className="view active">
            <CastleDefense lang={lang} sound={sound} celebrate={() => confetti.burstCenter(80, 0.35)} />
          </section>
        )}
        {view === "party" && (
          <section className="view active">
            <PartyGames key={`${partyFirst}-${partyOpen}`} openNow={partyOpen > 0} lang={lang} sound={sound} celebrate={() => confetti.burstCenter(110, 0.4)} game={partyFirst}
              joinCode={partyJoinCode} onJoined={() => setPartyJoinCode(null)} onBack={() => { setPartyFirst("tug"); setPartyOpen(0); setView("games"); }}
              guest={guest} onNeedAccount={() => setLockOpen("race-online")} onLobby={setPartyLobby}
              createNow={partyCreate} onCreateTaken={() => setPartyCreate(false)} />
          </section>
        )}
        {view === "race" && (
          <section className="view active">
            <RaceGame lang={lang} sound={sound} celebrate={() => confetti.burstCenter(90, 0.35)}
              guest={guest} onNeedAccount={() => setLockOpen("race-online")}
              joinCode={raceJoinCode} onJoined={() => setRaceJoinCode(null)} />
          </section>
        )}

        {view === "pop" && (
          <section className="view active">
            <div className="match-head">
              <div className="match-stat">
                <span className="match-stat-k">{lang === "ja" ? "スコア" : "Score"}</span>
                <span className="match-stat-v mono">{popScore}</span>
              </div>
              <div className="match-stat">
                <span className="match-stat-k">{lang === "ja" ? "コンボ" : "Combo"}</span>
                <span className="match-stat-v mono">{popCombo > 1 ? `×${popCombo}` : "–"}</span>
              </div>
              <div className="match-stat">
                <span className="match-stat-k">{lang === "ja" ? "ライフ" : "Lives"}</span>
                <span className="match-stat-v">{"❤️".repeat(popLives)}{"🖤".repeat(3 - popLives)}</span>
              </div>
            </div>

            {popReady && (
              <div className="match-done">
                <div className="match-done-title">{lang === "ja" ? "🎈 かずの風船ポップ" : "🎈 Number Pop"}</div>
                <SpeedPick speed={popSpeed} ja={lang === "ja"} onPick={playPop} />
              </div>
            )}
            {!popReady && !popOver && (
              <>
                <div className="pop-prompt mono">{popRound ? `${popRound.prompt} = ?` : "…"}</div>
                <div className={`pop-grid ${popPhase}`}>
                  {Array.from({ length: 9 }, (_, i) => {
                    const v = popRound?.holes[i] ?? null;
                    const up = v !== null && popPhase !== "hidden";
                    const isAns = popRound && v === popRound.answer;
                    const cls = `pop-balloon${up ? " up" : ""}${popPhase === "hit" && popHit === i ? " hit" : ""}${popPhase === "miss" && popHit === i ? " wrong" : ""}${popPhase === "miss" && popHit === null && isAns ? " reveal" : ""}`;
                    return (
                      <button key={i} className="pop-hole" onClick={() => popWhack(i)} aria-label={v === null ? "" : String(v)}>
                        <span className={cls}><img className="pop-face" src={`/games/sprites/balloon-${["red", "blue", "yellow", "green"][(i * 3 + (i > 4 ? 1 : 0)) % 4]}.webp`} alt="" draggable={false} /><span className="pop-num mono">{v === null ? "" : fmt(v)}</span></span>
                      </button>
                    );
                  })}
                </div>
                <p className="match-hint">{lang === "ja" ? "答えの風船をポップ！はやく！" : "Pop the balloon with the answer. Quick!"}</p>
              </>
            )}

            {popOver && (
              <div className="match-done">
                <div className="match-done-title">
                  {popOver.best && popOver.score > 0 ? (lang === "ja" ? "自己ベスト更新！" : "New best!") : (lang === "ja" ? "風船がにげた！" : "The balloons got away!")}
                </div>
                <div className="match-done-line mono">
                  <RollUp to={popOver.score} /> {lang === "ja" ? "点" : "pts"} · {lang === "ja" ? "ベスト" : "best"} {popBest}
                </div>
                <SpeedPick speed={popSpeed} ja={lang === "ja"} onPick={playPop} />
              </div>
            )}
          </section>
        )}

        {view === "match" && (
          <section className="view active">
            <div className="match-head">
              <div className="match-stat">
                <span className="match-stat-k">{lang === "ja" ? "ミス" : "Misses"}</span>
                <span className="match-stat-v mono">{matchMistakes}</span>
              </div>
              <div className="match-stat">
                <span className="match-stat-k">{lang === "ja" ? "自己ベスト" : "Best"}</span>
                <span className="match-stat-v mono">{matchBest}</span>
              </div>
            </div>
            <p className="match-hint">
              {lang === "ja" ? "式と答えをペアにしよう！" : "Pair each sum with its answer."}
            </p>

            <div className="match-grid" style={boardFitStyle(matchTiles.map((t) => t.text))}>
              {matchTiles.map((t) => {
                const cleared = matchDone.includes(t.id);
                const picked = matchPicked.some((p) => p.id === t.id);
                const wrong = matchWrong.includes(t.id);
                return (
                  <button
                    key={t.id}
                    className={`match-tile fit-tile${t.kind === "ans" ? " ans" : ""}${cleared ? " cleared" : ""}${picked ? " picked" : ""}${wrong ? " wrong" : ""}`}
                    onClick={() => onMatchTap(t)}
                    disabled={cleared}
                    aria-label={t.text}
                  >
                    <span className="mono fit-text">{t.text}</span>
                  </button>
                );
              })}
            </div>

            {matchResult && (
              <div className="match-done">
                <div className="match-done-title">
                  {matchResult.best
                    ? (lang === "ja" ? "自己ベスト更新！" : "New best!")
                    : (lang === "ja" ? "クリア！" : "Cleared!")}
                </div>
                <div className="match-done-line mono">
                  {matchResult.secs}s · {lang === "ja" ? "ミス" : "misses"} {matchMistakes} ·{" "}
                  <RollUp to={matchResult.score} /> {lang === "ja" ? "点" : "pts"}
                </div>
                <button className="btn btn-primary match-again" onClick={() => startMatch()}>
                  {lang === "ja" ? "もう一回" : "Play again"}
                </button>
              </div>
            )}
          </section>
        )}
        {view === "comp" && (
          <section className="view active">
            {compResult ? (
              <div className="practice-card comp-done">
                <div className="comp-done-medal">
                  {compResult.rank === 1 ? "🥇" : compResult.rank === 2 ? "🥈" : compResult.rank === 3 ? "🥉" : "🏅"}
                </div>
                <h3 className="comp-done-title">{compName}</h3>
                <div className="comp-done-rank">
                  {ja ? `${compResult.rank} 位` : rankLabel(compResult.rank)}
                </div>
                <div className="comp-done-stats">
                  <span>
                    <b className="mono">{compResult.correct}/{compResult.total}</b>
                    {ja ? "正解" : "correct"}
                  </span>
                  <span>
                    <b className="mono">{compResult.score}</b>
                    {ja ? "スコア" : "points"}
                  </span>
                </div>
                <div className="result-actions">
                  <button className="btn btn-primary" onClick={() => compId && openCompBoard(compId)}>
                    🏅 {ja ? "順位表" : "Leaderboard"}
                  </button>
                  <button className="btn btn-ghost" onClick={goHome}>{t.blitz.backHome}</button>
                </div>
              </div>
            ) : (
              <>
                <div className="comp-hud">
                  <span className="comp-hud-name">{compName}</span>
                  <span className={`comp-hud-clock mono${compLeft < 30000 ? " low" : ""}`}>
                    ⏱ {Math.floor(compLeft / 60000)}:{String(Math.floor((compLeft % 60000) / 1000)).padStart(2, "0")}
                  </span>
                </div>
                <div className="timer-bar-wrap comp-progress">
                  <div
                    className="review-progress-fill"
                    style={{ width: `${(compIdx / Math.max(1, compQs.length)) * 100}%` }}
                  />
                </div>
                <div className="practice-card">
                  <div className="mode-eyebrow">
                    {ja ? `第 ${compIdx + 1} 問 / ${compQs.length}` : `Question ${compIdx + 1} of ${compQs.length}`}
                  </div>
                  <div className="question mono">{compQs[compIdx]?.problem.prompt} = ?</div>
                  <div className="tile-grid">
                    {(compQs[compIdx]?.options ?? []).map((o) => (
                      <button key={o} className="choice-tile" onClick={() => onCompPick(o)}>
                        {fmt(o)}
                      </button>
                    ))}
                  </div>
                  <button
                    className="comp-skip"
                    onClick={() => {
                      if (compIdx + 1 >= compQs.length) finishCompetition(compAnswers);
                      else setCompIdx(compIdx + 1);
                    }}
                  >
                    {ja ? "スキップ →" : "Skip →"}
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {view === "review" && (
          <section className="view active">
            <div className="review-meta">
              <span>{lang === "ja" ? "なおした数" : "Fixed"} <b className="mono">{reviewFixed}</b></span>
              <span className="mono">{reviewIdx + 1} / {reviewQueue.length}</span>
            </div>
            <div className="timer-bar-wrap review-progress">
              <div
                className="review-progress-fill"
                style={{ width: `${((reviewIdx) / Math.max(1, reviewQueue.length)) * 100}%` }}
              />
            </div>
            <div
              ref={practiceCardRef}
              className={`practice-card${reviewFeedback === "ok" ? " correct-glow" : reviewFeedback === "bad" ? " wrong-glow" : ""}`}
            >
              <div className="mode-eyebrow">🩹 {lang === "ja" ? "もう一度チャレンジ" : "Second chance"}</div>
              <div className="question mono">{reviewQueue[reviewIdx]?.prompt} = ?</div>
              <div className="tile-grid">
                {reviewOptions.map((o) => (
                  <button
                    key={o}
                    className={`choice-tile${
                      reviewFeedback && o === reviewQueue[reviewIdx]?.answer ? " daily-right" : ""
                    }`}
                    onClick={() => onReviewAnswer(o)}
                  >
                    {fmt(o)}
                  </button>
                ))}
              </div>
              {reviewFeedback === "bad" && (
                <div className="review-answer">
                  {reviewQueue[reviewIdx]?.prompt} = {fmt(reviewQueue[reviewIdx]?.answer ?? 0)}
                </div>
              )}
            </div>
          </section>
        )}

        {view === "daily" && (
          <DailyView
            qs={dailyQs}
            idx={dailyStatus?.answered ?? 0}
            busy={dailyBusy}
            error={dailyErr}
            pick={dailyPick}
            done={dailyDone}
            status={dailyStatus}
            winners={dailyWinners}
            winnersLoading={!dailyWinnersLoaded}
            onStart={startDaily}
            lang={lang}
            onPick={onDailyPick}
            onHome={goHome}
          />
        )}

        {view === "tricks" && (
          <TricksView
            trickId={trickId}
            step={trickStep}
            num={trickNum}
            lang={lang}
            onOpen={(id) => {
              const tk = TRICK_BY_ID[id];
              setTrickId(id);
              setTrickStep(0);
              setTrickNum(tk.sample());
              haptic(12);
            }}
            onStep={(d) => {
              setTrickStep((s) => Math.max(0, s + d));
              haptic(8);
            }}
            onReroll={() => {
              if (trickId) setTrickNum(TRICK_BY_ID[trickId].sample());
              haptic(12);
            }}
            onBackToList={() => setTrickId(null)}
          />
        )}

        {view === "blitz" && blitzProblem && (
          <BlitzView
            problem={blitzProblem}
            options={blitzOptions}
            score={blitzScore}
            best={blitzBests[blitzLevelId] ?? 0}
            levelName={`${ja ? blitzLevel(blitzLevelId).nameJa : blitzLevel(blitzLevelId).name}${blitzHardRun ? (ja ? " · 🔥ハード" : " · 🔥Hard") : ""}`}
            levelIcon={blitzLevel(blitzLevelId).icon}
            hearts={blitzHearts}
            timerKey={blitzTimerKey}
            timerMs={blitzTimerMs}
            feedback={blitzFeedback}
            cardRef={blitzCardRef}
            onSelect={onBlitzSelect}
            lang={lang}
            t={t}
          />
        )}
      </main>

      {stageIntro !== null && (
        <div className="stage-intro-flash">
          <div className="stage-intro-text">
            {stageIntro === STAGE_COUNT
              ? lang === "ja"
                ? "ボス戦！"
                : "BOSS BATTLE!"
              : lang === "ja"
              ? `ステージ ${stageIntro}`
              : `STAGE ${stageIntro}`}
          </div>
          <div className="stage-intro-go">{lang === "ja" ? "スタート！" : "GO!"}</div>
        </div>
      )}

      <footer ref={footerRef} className={`footerbar active${view === "arena" && !(sprintRef.current || sprintOver) ? " arena-foot" : ""}${view === "home" || view === "games" || view === "train" || dailyTab ? " home-dock" : ""}`} style={{ display: "flex" }}>
        {(view === "home" || view === "games") && guest ? (
          /* The home dock: a floating rounded bar with the games as a big raised
             PLAY button in the middle — the game is the point, everything else
             sits around it. For a guest, Save is a small chip, not a rival. */
          <div className="dock-bar">
            <button className={`bottomnav-item${view === "home" ? " active" : ""}`} onClick={goHome}>
              <span className="bottomnav-icon"><UiIcon name="home" /></span>
              <span>{lang === "ja" ? "ホーム" : "Home"}</span>
            </button>
            <button className={`dock-play${view === "games" ? " on" : ""}`} onClick={openGames} aria-label={lang === "ja" ? "ゲームであそぶ" : "Play games"} aria-current={view === "games" ? "page" : undefined}>
              <span className="dock-play-ico" aria-hidden="true"><UiIcon name="play" /></span>
              <span className="dock-play-label">{lang === "ja" ? "あそぶ" : "PLAY"}</span>
            </button>
            <a className="dock-save" href="/signup?from=%2F">
              <span className="bottomnav-icon" aria-hidden="true"><UiIcon name="save" /></span>
              <span>{lang === "ja" ? "保存" : "Save"}</span>
            </a>
          </div>
        ) : view === "home" || view === "games" || view === "train" || dailyTab ? (
          <div className="dock-bar">
            <button className={`bottomnav-item${navAt === "home" ? " active" : ""}`} onClick={goHome} aria-current={navAt === "home" ? "page" : undefined}>
              <span className="bottomnav-icon"><UiIcon name="home" /></span>
              <span>{lang === "ja" ? "ホーム" : "Home"}</span>
            </button>
            <button className={`bottomnav-item${navAt === "daily" ? " active" : ""}${dailyStatus?.played ? " done" : ""}`} onClick={openDailyTab} aria-current={navAt === "daily" ? "page" : undefined}>
              <span className="bottomnav-icon">
                <UiIcon name="today" />
                {!dailyStatus?.played && <span className="nav-dot" aria-hidden="true" />}
              </span>
              <span>{lang === "ja" ? "毎日" : "Daily"}</span>
            </button>
            <button className={`dock-play${view === "games" ? " on" : ""}`} onClick={openGames} aria-label={lang === "ja" ? "ゲームであそぶ" : "Play games"} aria-current={view === "games" ? "page" : undefined}>
              <span className="dock-play-ico" aria-hidden="true"><UiIcon name="play" /></span>
              <span className="dock-play-label">{lang === "ja" ? "あそぶ" : "PLAY"}</span>
            </button>
            <button className={`bottomnav-item${navAt === "train" ? " active" : ""}`} onClick={openTrain} aria-current={navAt === "train" ? "page" : undefined}>
              <span className="bottomnav-icon"><UiIcon name="dojo" /></span>
              <span>{lang === "ja" ? "道場" : "Dojo"}</span>
            </button>
            <button className={`bottomnav-item${navAt === "rank" ? " active" : ""}`} onClick={toggleLeaderboard} aria-current={navAt === "rank" ? "page" : undefined}>
              {/* my league's own badge (leaf, wind, thunder, crown) in place of the trophy */}
              <span className="bottomnav-icon">
                {myLeague !== null ? <LeagueBadge tier={myLeague} size="26px" /> : <UiIcon name="league" />}
                {myLeague !== null && rankMove !== 0 && (
                  <span className={`nav-move ${rankMove > 0 ? "up" : "down"}`}
                    aria-label={lang === "ja" ? (rankMove > 0 ? `きのうより${rankMove}つ上` : `きのうより${-rankMove}つ下`) : (rankMove > 0 ? `Up ${rankMove} since yesterday` : `Down ${-rankMove} since yesterday`)}>
                    {rankMove > 0 ? "▲" : "▼"}{Math.min(99, Math.abs(rankMove))}
                  </span>
                )}
              </span>
              {myLeague !== null
                ? <span className="nav-league-name" style={{ color: rankLeague(myLeague).color }}
                    aria-label={lang === "ja" ? `リーグ：${rankLeague(myLeague).nameJa}` : `League: ${rankLeague(myLeague).name}`}>
                    {lang === "ja" ? `${rankLeague(myLeague).nameJa.replace(/の?忍者$/, "")}リーグ` : rankLeague(myLeague).name.replace(" Ninja", "")}
                  </span>
                : <span>{lang === "ja" ? "リーグ" : "League"}</span>}
            </button>
          </div>
        ) : (
          <>
            <button className="btn btn-ghost back-footer-btn" aria-label="Back" onClick={handleBack}>
              ←<span className="back-word"> {lang === "ja" ? "戻る" : "Back"}</span>
            </button>
            {view === "party" && partyLobby && roomBar}
            {view === "topic" && (
              <button className="btn btn-primary" onClick={() => openStageMap(currentTopicId!)}>
                {t.stageMap.seeStageMap}
              </button>
            )}
            {view === "practice" && (
              <>
                {/* Mid-question, the lesson is an overlay you can close and
                    carry on from, not a navigation that throws the question
                    away. The steps sheet pauses the clock while it is up. */}
                <button className="btn btn-ghost" onClick={() => setHintOpen(true)}>
                  {t.practice.lesson}
                </button>
                {(curMode === "choice" || curMode === "target" || curMode === "balloon" || curMode === "numberline" || curMode === "catch") &&
                  curSelection === null &&
                  (fiftyLeft > 0 ? (
                    <button className="btn btn-ghost fifty-btn" onClick={useFiftyFifty}>
                      🎯 50/50
                    </button>
                  ) : (inventory?.fiftyTokens ?? 0) > 0 && eliminated.length === 0 ? (
                    <button className="btn btn-ghost fifty-btn" onClick={useFiftyToken}>
                      🧹 50/50 <span className="token-count mono">×{inventory?.fiftyTokens}</span>
                    </button>
                  ) : null)}
                {(inventory?.hintTokens ?? 0) > 0 && curSelection === null && (
                  <button className="btn btn-ghost hint-btn" onClick={useHintToken}>
                    💡 {lang === "ja" ? "ヒント" : "Hint"} <span className="token-count mono">×{inventory?.hintTokens}</span>
                  </button>
                )}
                {curMode === "type" && (
                  <button className="btn btn-primary" disabled={!checkEnabled} onClick={checkPractice}>
                    {t.practice.check}
                  </button>
                )}
              </>
            )}
            {view === "arena" && (
              <>
                <button className="btn btn-ghost" onClick={() => loadPuzzle(puzIdx - 1)}>{lang === "ja" ? "◀ 前へ" : "◀ Prev"}</button>
                {!boardLocked && (
                  <button className="btn btn-ghost" onClick={onHint} disabled={hintBusy}>
                    {t.arena.hint}
                    {!guest && <span className="hint-cost">{(inventory?.hintTokens ?? 0) > 0 ? `×${inventory?.hintTokens}` : `${HINT_COST}💎`}</span>}
                  </button>
                )}
                <button className="btn btn-ghost" onClick={() => loadPuzzle(puzIdx)}>{t.arena.reset}</button>
                <button className="btn btn-primary" onClick={() => loadPuzzle(puzIdx + 1)}>{t.arena.next}</button>
              </>
            )}
          </>
        )}
      </footer>

      {bestNudge && !onMenus && (
        <div className="best-nudge" role="status" onClick={() => setBestNudge(null)}>
          <span className="best-nudge-cup" aria-hidden="true">🏆</span>
          <span>{lang === "ja"
            ? <>自己ベスト <b className="mono">{bestText(bestNudge.id, bestNudge.best)}</b>。記録をぬりかえよう！</>
            : <>Your best: <b className="mono">{bestText(bestNudge.id, bestNudge.best)}</b>. Can you beat it?</>}</span>
        </div>
      )}

      {feedback?.show && (
        <div className={`feedback-banner show ${feedback.ok ? "good" : "bad"}${feedback.open ? " trick-open" : ""}`} style={{ bottom: footerH }}>
          <div className="feedback-sfx-stamp">{lang === "ja" ? (feedback.ok ? "ピンポン♪" : "ブブー") : (feedback.ok ? "Ding! ♪" : "Buzz!")}</div>
          <div className="feedback-inner">
            <div className="feedback-icon">{feedback.ok ? "◯" : "✕"}</div>
            <div className="feedback-text">
              <div className="t1">{feedback.ok ? t.practice.correct : t.practice.incorrect}</div>
              <div className="t2">{feedback.t2}</div>
            </div>
            {feedback.trick && !feedback.open && (
              <button className="btn feedback-trick-btn" onClick={openTrick}>💡 {lang === "ja" ? "コツ" : "Trick"}</button>
            )}
            <button className="btn" style={{ flex: "0 0 auto" }} onClick={onFeedbackContinue}>
              {t.practice.continueBtn}
            </button>
            {feedback.open && currentTopic && (
              <div className="feedback-trick">
                <div className="feedback-trick-head">💡 {lang === "ja" ? `コツ：${currentTopic.sutraEnJa}` : `The trick: ${currentTopic.sutraEn}`}</div>
                <ol>
                  {(lang === "ja" ? currentTopic.stepsJa : currentTopic.steps).map((step, i) => <li key={i}>{step}</li>)}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {stageResult && (
        <div className="show" id="stageResult" style={{ display: "flex", position: "fixed", inset: 0, zIndex: 55, alignItems: "center", justifyContent: "center", background: "rgba(15,15,30,.6)", backdropFilter: "blur(3px)" }}>
          <div className={`result-card${stageResult.isBoss && stageResult.passed ? " boss-clear" : ""}`}>
            {stageResult.isBoss && (
              <div className="boss-badge">{stageResult.passed ? t.result.bossDefeated : t.result.bossStage}</div>
            )}
            {currentTopic && (() => {
              const m = monsterFor(currentTopic.id, stageResult.n, lang);
              return (
                <div className={`result-monster${stageResult.passed ? " beaten" : ""}`}>
                  <span className="result-monster-emoji">{m.emoji}</span>
                  <span className="result-monster-line">
                    {stageResult.passed
                      ? (stageResult.isBoss
                        ? (lang === "ja" ? `${m.name}を制覇した！` : `You conquered ${m.name}!`)
                        : (lang === "ja" ? `${m.name}をたおした！` : `You beat ${m.name}!`))
                      : (lang === "ja" ? `${m.name}はまだ元気…` : `${m.name} is still standing…`)}
                  </span>
                </div>
              );
            })()}
            <div className={`hanko ${stageResult.passed ? "" : "fail"}`}>
              <span className="jp">{lang === "ja" ? (stageResult.passed ? "勝利" : "再戦") : (stageResult.passed ? "WIN" : "AGAIN")}</span>
              <span className="en">{stageResult.passed ? t.result.clear : t.result.retry}</span>
            </div>
            <div className="result-stars">
              {[0, 1, 2].map((i) => (
                <span key={i} className={i < stageResult.stars ? "on pop" : ""}>
                  ★
                </span>
              ))}
            </div>
            {/* A clean sweep deserves to be called one — three stars alone
                does not distinguish 5/5 from a scrape. */}
            {stageResult.correct === QUESTIONS_PER_STAGE && (
              <div className="result-perfect">
                <span>{lang === "ja" ? "全問正解！" : "PERFECT"}</span>
              </div>
            )}
            <div className="result-sub">{t.result.correctOf(stageResult.correct, QUESTIONS_PER_STAGE)}</div>
            {stageResult.isBoss && stageResult.passed && stageResult.gemsGained > 0 && !chestOpen ? (
              <button className="loot-chest" onClick={() => { setChestOpen(true); sound.levelUp(); confetti.burstCenter(80, 0.45); haptic([20, 40, 20]); }}>
                <span className="loot-chest-ic">🎁</span>
                <span>{lang === "ja" ? "たからばこをあける！" : "Open the treasure!"}</span>
              </button>
            ) : (
              <div className={`result-gems${stageResult.isBoss && stageResult.passed && chestOpen ? " loot-open" : ""}`}><RollUp to={stageResult.gemsGained} prefix="+" /> 💎</div>
            )}
            {stageResult.passed && tree && tree.drops > 0 && (
              <div className="result-tree">💧 {lang === "ja" ? `きみの木に水をあげたよ ${tree.drops}/${TREE_DROPS}` : `You watered your tree ${tree.drops}/${TREE_DROPS}`}</div>
            )}


            {/* Stars say how you did; this says what to fix. Missed questions
                lead, because those are the ones worth a second look. */}
            {stageLog.length > 0 && (
              <div className="run-recap">
                <div className="run-recap-head">
                  {lang === "ja" ? "このステージのふりかえり" : "How it went"}
                  {stageLog.some((e) => !e.ok) && (
                    <span className="run-recap-cta">{lang === "ja" ? "✕をタップして解き方を見る" : "tap a ✕ for the method"}</span>
                  )}
                </div>
                {[...stageLog]
                  .map((e, i) => ({ ...e, i }))
                  .sort((a, b) => Number(a.ok) - Number(b.ok) || a.i - b.i)
                  .map((e) => (
                    <div
                      key={e.i}
                      className={`run-row${e.ok ? " ok" : " tap"}`}
                      role={e.ok ? undefined : "button"}
                      tabIndex={e.ok ? undefined : 0}
                      onClick={e.ok ? undefined : () => setHintOpen(true)}
                      onKeyDown={e.ok ? undefined : (ev) => { if (ev.key === "Enter" || ev.key === " ") setHintOpen(true); }}
                      title={e.ok ? undefined : lang === "ja" ? "解き方を見る" : "Show me how"}
                    >
                      <span className="run-mark">{e.ok ? "◯" : "✕"}</span>
                      <span className="run-q mono">{e.prompt}</span>
                      <span className="run-a mono">
                        {e.ok ? (
                          fmt(e.answer)
                        ) : (
                          <>
                            <s>{e.given}</s> <strong>{fmt(e.answer)}</strong>
                          </>
                        )}
                      </span>
                    </div>
                  ))}
              </div>
            )}
            <div className="result-actions">
              {stageResult.passed ? (
                stageResult.n < STAGE_COUNT ? (
                  <button className="btn btn-primary" onClick={() => afterStageResult("next")}>{t.result.nextStage}</button>
                ) : nextTopicOpen ? (
                  <button className="btn btn-primary" onClick={() => afterStageResult("nextTopic")}>
                    {lang === "ja" ? "次のトピックへ →" : "Next topic →"}
                  </button>
                ) : (
                  <button className="btn btn-primary" onClick={() => afterStageResult("map")}>{t.result.backToMap}</button>
                )
              ) : (
                <button className="btn btn-primary" onClick={() => afterStageResult("retry")}>{t.result.retryStage}</button>
              )}
              <button className="btn btn-ghost" onClick={() => afterStageResult("map")}>{t.result.map}</button>
            </div>
            {stageResult.passed && stageResult.n === STAGE_COUNT && !nextTopicOpen && guest && nextTopicIdx < TOPICS.length && (
              <a className="result-signup" href="/signup?from=%2F">
                🔓 {lang === "ja" ? "次のトピックは無料アカウントでひらくよ。登録してつづけよう！" : "The next topic opens with a free account. Sign up to keep going!"}
              </a>
            )}
          </div>
        </div>
      )}

      {celebrate && (
        <div className="show" id="celebrate">
          <div className="celebrate-card">
            <div className="mascot-big"><Mascot mood={celebrate.mood} /></div>
            <h3>{celebrate.title}</h3>
            <p>{celebrate.body}</p>
            <button className="btn btn-primary" style={{ flex: "none", padding: "14px 28px" }} onClick={() => setCelebrate(null)}>
              {t.celebrate.continueBtn}
            </button>
          </div>
        </div>
      )}

      {chestReward !== null && (
        <div className="show" id="dailyChest">
          <div className="chest-card">
            {!chestOpened ? (
              /* The card says "tap to open", so the whole card is the target.
                 Only the 64px emoji used to be clickable, which reads as the
                 dialog being stuck — especially with a mouse. */
              <button
                className="chest-open-btn"
                onClick={() => {
                  setChestOpened(true);
                  confetti.burstCenter(90, 0.5);
                  sound.levelUp();
                  haptic([20, 60, 20]);
                }}
                aria-label={lang === "ja" ? "デイリーチェストを開ける" : "Open the daily chest"}
              >
                <span className="chest-box">🎁</span>
                <h3><StreakIcon lit /> {lang === "ja" ? `${dailyStreak}日連続のごほうび！` : `${dailyStreak}-day streak reward!`}</h3>
                <p>{lang === "ja" ? "宝箱をタップして開けよう" : "Tap the chest to open it"}</p>
              </button>
            ) : (
              <>
                <div className="chest-box opened">🎉</div>
                <h3>+{chestReward} 💎</h3>
                <p>{lang === "ja" ? `次の宝箱は ${nextChestDay(dailyStreak)}日連続で！` : `Next chest at a ${nextChestDay(dailyStreak)}-day streak!`}</p>
                <button className="btn btn-primary" style={{ flex: "none", padding: "14px 28px" }} onClick={() => setChestReward(null)}>
                  {lang === "ja" ? "やった！" : "Nice!"}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {blitzOver && (
        <div className="show" id="blitzOver">
          <div className="celebrate-card">
            <h3>⚡ {t.blitz.over}</h3>
            <p>
              {t.blitz.scoreLabel}: {blitzScore}
              {blitzJustBeatBest ? ` ${t.blitz.newBest}` : ""}
            </p>
            <div className="blitz-over-actions">
              <button className="score-share-btn" onClick={() => openShare("blitz")}>
                📤 {t.share.shareBtn}
              </button>
              <button className="score-duel-btn" onClick={openFriends}>
                ⚔️ {lang === "ja" ? "対戦を申し込む" : "Challenge a friend"}
              </button>
            </div>
            <div className="result-actions">
              <button className="btn btn-primary" onClick={() => startBlitz()}>{t.blitz.playAgain}</button>
              <button className="btn btn-ghost" onClick={() => { setBlitzOver(false); goHome(); }}>{t.blitz.backHome}</button>
            </div>
          </div>
        </div>
      )}

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        focus={shareFocus}
        onFocus={setShareFocus}
        lang={lang}
        t={t}
        stats={{
          level: li.level,
          rank,
          lessons: TOPICS.reduce((n, tp) => n + Math.min(STAGE_COUNT, progress.topics[tp.id]?.cleared ?? 0), 0),
          lessonsTotal: TOPICS.length * STAGE_COUNT,
          cards: cardCount,
          cardsTotal: CARDS.length,
          dailyStreak,
          bestStreakEver,
          blitzBest: Math.max(0, ...Object.values(blitzBests)),
          bossClears,
          solvedCount,
          totalPuzzles: PUZZLES.length,
        }}
      />

      <canvas ref={confetti.canvasRef} id="confettiCanvas" style={{ position: "fixed", inset: 0, zIndex: 60, pointerEvents: "none" }} />
    </div>
  );
}

// Mirrors the book's example card: "tens x → y / units a → b" lines on the left,
// right-angle elbow arrows off the two digits, answer in a green box.

/* The admin's edit panel for one lesson. Only the prose is editable — the
   rule steps, the mascot's tip, the blurb — and only for the signed-in admin,
   which the server re-checks on save. Empty fields fall back to the code. */

/* Mounted fresh for every question — the parent passes key={timerKey} — so
   the clock starts from `timerMs` by construction rather than by an effect
   that resets state. */

/* A draining bar plus the seconds left, for one side's turn. Owns its own
   ticking so the board does not re-render ten times a second; remounted by
   key whenever the turn (turnAt) changes. onExpire fires once. */
function TurnClock({ since, seconds, onExpire }: { since: number; seconds: number; onExpire: () => void }) {
  const total = seconds * 1000;
  const [left, setLeft] = useState(() => Math.max(0, total - (Date.now() - since)));
  const fired = useRef(false);
  const expire = useRef(onExpire);
  useEffect(() => { expire.current = onExpire; }, [onExpire]);
  useEffect(() => {
    const id = setInterval(() => {
      const l = Math.max(0, total - (Date.now() - since));
      setLeft(l);
      if (l <= 0 && !fired.current) { fired.current = true; clearInterval(id); expire.current(); }
    }, 100);
    return () => clearInterval(id);
  }, [since, total]);
  const secs = Math.ceil(left / 1000);
  return (
    <>
      <span className={`ttt-clock-bar${left < 3000 ? " low" : ""}`} style={{ width: `${(left / total) * 100}%` }} aria-hidden="true" />
      <span className={`ttt-clock mono${left < 3000 ? " low" : ""}`} aria-label={`${secs} seconds`}>{secs}</span>
    </>
  );
}
