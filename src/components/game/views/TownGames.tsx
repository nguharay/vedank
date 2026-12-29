"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RunResults } from "./RunResults";
import { SpeedPick, bestKeyAt, useSpeed, type Speed } from "./SpeedPick";
import { EmojiArt, Sprite } from "../Art";
import { Mascot } from "../Mascot";
import { Person } from "../Person";
import { haptic } from "../util";
import type { useSound } from "../useSound";
import {
  buildKonbiniQ, konbiniLevel, konbiniPatience, type KonbiniQ,
  buildCrossword, type Crossword,
  buildCrossMath, cmSolved, cmLineOk, type CrossMath,
} from "@/lib/game/minigames";

type Sound = ReturnType<typeof useSound>;
type Props = { lang: "en" | "ja"; sound: Sound; celebrate: () => void; };

function readBest(key: string) {
  try { return Number(localStorage.getItem(key) || 0); } catch { return 0; }
}
function writeBest(key: string, v: number) {
  try { localStorage.setItem(key, String(v)); } catch {}
}
/* The level to open a puzzle game on: where the player was last time (kept
   in `atKey`), or, for players from before that was kept, the one after
   their best. */
function resumeLevel(atKey: string, bestKey: string) {
  const at = readBest(atKey);
  if (at > 0) return at;
  const best = readBest(bestKey);
  return best > 0 ? best + 1 : 1;
}
const yen = (n: number) => `¥${n.toLocaleString("en-US")}`;
/* Only ever called from handlers and timers, never during render. */
const clock = () => performance.now();
/* a seed for a drawn customer (Person) */
const randShopper = () => Math.floor(Math.random() * 100000);

function LevelUp({ lv, text, ja }: { lv: number; text: string; ja: boolean }) {
  return (
    <div key={lv} className="sushi-levelup">
      <b>{ja ? `レベル ${lv}！` : `Level ${lv}!`}</b>
      <span>{text}</span>
    </div>
  );
}

/* ---------- 🏪 Konbini Cashier ----------
   The front customer puts their items down and pays; the register shows the
   total and what they handed over. Give the right change before they lose
   patience. Wrong change costs patience; a customer who walks out is a
   strike. */
const KONBINI_KEY = "sutraSprint.konbiniBest";
const KONBINI_NOTES: Record<number, { en: string; ja: string }> = {
  2: { en: "¥98 prices, all from 9, last from 10!", ja: "¥98の値段が登場！" },
  3: { en: "Two items at a time", ja: "2つ買うお客さん" },
  4: { en: "Bigger baskets, ¥5,000 notes", ja: "たくさん買って5,000円札" },
  5: { en: "¥10,000 notes!", ja: "1万円札！" },
  6: { en: "Customers add coins to get round change", ja: "小銭をたしてキリのいいおつりに" },
};

export function KonbiniCashier({ lang, sound, celebrate }: Props) {
  const ja = lang === "ja";
  const { speed, rate, at: speedAt, choose } = useSpeed("konbini");
  const [phase, setPhase] = useState<"ready" | "play" | "over">("ready");
  const [q, setQ] = useState<KonbiniQ | null>(null);
  const [queue, setQueue] = useState<number[]>([]);
  const [mood, setMood] = useState<"wait" | "happy" | "angry">("wait");
  const [picked, setPicked] = useState<number | null>(null);
  const [served, setServed] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [pct, setPct] = useState(1);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [levelUp, setLevelUp] = useState<{ lv: number; text: string } | null>(null);
  const s = useRef({ served: 0, strikes: 0, deadline: 0, total: 0, busy: false, tick: 0 as unknown as ReturnType<typeof setInterval>, timer: 0 as unknown as ReturnType<typeof setTimeout> });

  function stopAll() { clearInterval(s.current.tick); clearTimeout(s.current.timer); }
  useEffect(() => () => stopAll(), []);


  function nextCustomer(advance: boolean) {
    const st = s.current;
    if (advance) setQueue((qq) => [...qq.slice(1), randShopper()]);
    setQ(buildKonbiniQ(st.served));
    setPicked(null); setMood("wait"); setPct(1);
    st.total = konbiniPatience(st.served) * 1000 / rate.current;
    st.deadline = clock() + st.total;
    st.busy = false;
  }

  function tick() {
    const st = s.current;
    if (st.busy) return;
    const left = st.deadline - clock();
    setPct(Math.max(0, left / st.total));
    if (left <= 0) walkout();
  }

  function walkout() {
    const st = s.current;
    st.busy = true;
    st.strikes += 1; setStrikes(st.strikes);
    setMood("angry"); sound.wrong(); haptic(40);
    st.timer = setTimeout(() => { if (st.strikes >= 3) end(); else nextCustomer(true); }, 1300);
  }

  function pick(v: number) {
    const st = s.current;
    if (!q || st.busy || phase !== "play") return;
    setPicked(v);
    if (v !== q.answer) {
      sound.wrong(); haptic(30);
      st.deadline -= st.total * 0.3;
      setTimeout(() => setPicked(null), 450);
      return;
    }
    st.busy = true;
    sound.correct(); haptic(12);
    const before = konbiniLevel(st.served);
    st.served += 1; setServed(st.served);
    const after = konbiniLevel(st.served);
    if (after > before) {
      const note = KONBINI_NOTES[after];
      setLevelUp({ lv: after, text: note ? (ja ? note.ja : note.en) : (ja ? "お店がこんできた！" : "The store is getting busy!") });
      sound.levelUp(); celebrate();
      setTimeout(() => setLevelUp(null), 2600);
    }
    setMood("happy");
    st.timer = setTimeout(() => nextCustomer(true), 1100);
  }

  function start() {
    stopAll();
    const st = s.current;
    st.served = 0; st.strikes = 0;
    setServed(0); setStrikes(0); setNewBest(false);
    setBest(readBest(bestKeyAt(KONBINI_KEY, speedAt.current)));
    setQueue([randShopper(), randShopper(), randShopper(), randShopper()]);
    setPhase("play");
    st.tick = setInterval(tick, 100);
    nextCustomer(false);
  }

  function end() {
    stopAll();
    const sc = s.current.served;
    const prev = readBest(bestKeyAt(KONBINI_KEY, speedAt.current));
    if (sc > prev) { writeBest(bestKeyAt(KONBINI_KEY, speedAt.current), sc); setBest(sc); setNewBest(true); celebrate(); } else setBest(prev);
    setPhase("over");
  }

  const front = queue[0];
  /* start at the speed tapped (Play again keeps the last one) */
  function play(sp: Speed) { choose(sp); start(); }

  return (
    <div className="rg">
      <div className="match-head">
        <div className="match-stat"><span className="match-stat-k">{ja ? "お客さん" : "Served"}</span><span className="match-stat-v mono">{served}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "レベル" : "Level"}</span><span className="match-stat-v mono">{konbiniLevel(served)}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "評判" : "Rating"}</span><span className="match-stat-v">{"⭐".repeat(3 - strikes)}{"✖️".repeat(strikes)}</span></div>
      </div>

      <div className="konbini-scene">
        <div className="konbini-sign" aria-hidden="true"><span className="k1" /><span className="k2" /><span className="k3" /><b>{ja ? "コンビニ" : "KONBINI"}</b></div>
        <div className="konbini-shelves" aria-hidden="true">🍙🥤🍞🍫🍜🧃🍪🥛</div>
        <div className="konbini-floor">
          <div className="konbini-queue" aria-hidden="true">
            {queue.slice(1).map((f) => <span key={f}><Person seed={f} mood="wait" /></span>)}
          </div>
          {phase === "play" && front && (
            <div className={`konbini-customer ${mood}`}>
              <span className="konbini-face"><Person seed={front} mood={mood === "happy" ? "happy" : mood === "angry" ? "angry" : pct > 0.5 ? "wait" : "cross"} /></span>
              {mood === "happy" && <span className="sushi-bubble happy">{ja ? "ありがとう！" : "Thanks!"}</span>}
              {mood === "angry" && <span className="sushi-bubble angry">{ja ? "おそい！" : "Too slow!"}</span>}
            </div>
          )}
          <div className="konbini-counter">
            <span className="konbini-till" aria-hidden="true"><Sprite id="k-till" /></span>
            <span className="konbini-clerk" aria-hidden="true"><Mascot animated={false} pose="hello" className="sprite" /></span>
            {q && phase === "play" && (
              <div className="konbini-items">
                {q.items.map((it, i) => (
                  <span key={i} className="konbini-item"><span><EmojiArt e={it.emoji} /></span><i className="mono">{yen(it.yen)}</i></span>
                ))}
              </div>
            )}
          </div>
        </div>
        {phase === "play" && q && (
          <div className="konbini-register">
            <div><span>{ja ? "合計" : "Total"}</span><b className="mono">{yen(q.total)}</b></div>
            <div><span>{ja ? "お預かり" : "Paid"}</span><b className="mono">{yen(q.paid)}</b></div>
            <div className="change"><span>{ja ? "おつり" : "Change"}</span><b className="mono">¥ ?</b></div>
          </div>
        )}
        {phase === "play" && mood === "wait" && <div className="sushi-patience konbini-timer"><i style={{ width: `${pct * 100}%` }} /></div>}
        {levelUp && <LevelUp lv={levelUp.lv} text={levelUp.text} ja={ja} />}

        {phase === "ready" && (
          <div className="rg-card">
            <div className="rg-card-title">{ja ? "🏪 コンビニのレジ" : "🏪 Konbini Cashier"}</div>
            <p className="rg-card-sub">{ja ? "お客さんにおつりをわたそう！まちがえたり、おそかったりするとお客さんがおこるよ。" : "Give each customer the right change, quickly! Wrong or slow change makes them cross."}</p>
            <SpeedPick speed={speed} ja={ja} onPick={play} />
          </div>
        )}
        {phase === "over" && <RunResults game="konbini" score={served} prevBest={best} newBest={newBest} lang={lang} onAgain={start} detail={ja ? "おきゃくさん" : "customers"} />}
        {phase === "over" && (
          <div className="rg-card">
            <div className="rg-card-title">{newBest && served > 0 ? (ja ? "自己ベスト更新！" : "New best!") : (ja ? "閉店です" : "Store closed")}</div>
            <div className="match-done-line mono">{served} {ja ? "人" : "served"} · {ja ? `レベル ${konbiniLevel(served)}` : `Level ${konbiniLevel(served)}`} · {ja ? "ベスト" : "best"} {best}</div>
            <SpeedPick speed={speed} ja={ja} onPick={play} />
          </div>
        )}
      </div>

      {phase === "play" && q && (
        <>
          <div className="race-q mono">{yen(q.paid)} − {yen(q.total)} = ?</div>
          <div className="rg-answers">
            {q.options.map((o) => (
              <button key={o} className={`rg-ans mono${picked === o ? (o === q.answer ? " right" : " wrong") : ""}`} onClick={() => pick(o)} disabled={mood !== "wait"}>
                {yen(o)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- 🧩 Number Crossword ----------
   No clock: a thinking game. Tap a blank, type its number with the keypad,
   and when every blank is filled the grid checks itself. Each solved grid
   is the next level; a wrong check marks the wrong cells so you can fix
   them. */
const CROSS_KEY = "sutraSprint.crossBest";
const CROSS_AT = "sutraSprint.crossAt";        /* the level to resume on */

export function NumberCrossword({ lang, sound, celebrate }: Props) {
  const ja = lang === "ja";
  const [level, setLevel] = useState(1);
  const [grid, setGrid] = useState<Crossword | null>(null);
  const [vals, setVals] = useState<Record<number, string>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [tries, setTries] = useState(0);
  const [best, setBest] = useState(() => readBest(CROSS_KEY));

  function load(lv: number) {
    const g = buildCrossword(lv);
    setLevel(lv); setGrid(g); setVals({}); setWrong([]); setSolved(false); setTries(0);
    setSel(g.blanks[0] ?? null);
    writeBest(CROSS_AT, lv);
  }
  /* first grid on mount: back on the level the player was on last time */
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    /* the puzzle is random, so it is built after mount, not during render */
    load(resumeLevel(CROSS_AT, CROSS_KEY));
  }, []);

  const maxDigits = grid && Math.max(...grid.cells) >= 10 ? 2 : 1;

  function check(next: Record<number, string>) {
    if (!grid) return;
    const bad = grid.blanks.filter((i) => Number(next[i]) !== grid.cells[i]);
    /* a different filling can still satisfy every sum — accept any grid whose sums hold */
    const n = grid.size;
    const val = (i: number) => (grid.blanks.includes(i) ? Number(next[i]) : grid.cells[i]);
    const rowsOk = grid.rowSums.every((sum, r) => Array.from({ length: n }, (_, c) => val(r * n + c)).reduce((a, b) => a + b, 0) === sum);
    const colsOk = grid.colSums.every((sum, c) => Array.from({ length: n }, (_, r) => val(r * n + c)).reduce((a, b) => a + b, 0) === sum);
    if (rowsOk && colsOk) {
      setSolved(true); setWrong([]); sound.stageClear(); haptic([15, 30, 15]);
      if (level > best) { writeBest(CROSS_KEY, level); setBest(level); }
      writeBest(CROSS_AT, level + 1);
      if (level % 3 === 0) celebrate();
      return;
    }
    setWrong(bad); setTries((t) => t + 1); sound.wrong(); haptic(30);
  }

  function key(k: string) {
    if (!grid || sel === null || solved) return;
    const cur = vals[sel] ?? "";
    let v = cur;
    if (k === "⌫") v = cur.slice(0, -1);
    else if (cur.length < maxDigits) v = cur + k;
    else v = k;
    const next = { ...vals, [sel]: v };
    setVals(next); setWrong((w) => w.filter((i) => i !== sel)); sound.click();
    /* a full cell moves on to the next empty blank; a full grid checks itself */
    if (v.length === maxDigits && k !== "⌫") {
      const empty = grid.blanks.find((i) => !(next[i] ?? "").length);
      if (empty !== undefined) setSel(empty);
      else check(next);
    }
  }

  if (!grid) return <div className="rg" />;
  const n = grid.size;
  return (
    <div className="rg">
      <div className="match-head">
        <div className="match-stat"><span className="match-stat-k">{ja ? "レベル" : "Level"}</span><span className="match-stat-v mono">{level}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "まちがい" : "Retries"}</span><span className="match-stat-v mono">{tries}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "ベスト" : "Best"}</span><span className="match-stat-v mono">{best ? `Lv.${best}` : "–"}</span></div>
      </div>

      <p className="match-hint">{ja ? "たて・よこの合計があうように、空いているマスをうめよう。" : "Fill the empty squares so every row and column adds up."}</p>
      <div className="cross-grid" style={{ gridTemplateColumns: `repeat(${n}, 1fr) auto` }}>
        {Array.from({ length: n }, (_, r) => (
          <FragmentRow key={r}>
            {Array.from({ length: n }, (_, c) => {
              const i = r * n + c;
              const blank = grid.blanks.includes(i);
              return (
                <button key={i} className={`cross-cell${blank ? " blank" : ""}${sel === i && !solved ? " sel" : ""}${wrong.includes(i) ? " wrong" : ""}${solved && blank ? " ok" : ""}`}
                  onClick={() => blank && !solved && setSel(i)} disabled={!blank} aria-label={blank ? (ja ? "空きマス" : "blank") : String(grid.cells[i])}>
                  <span className="mono">{blank ? (vals[i] ?? "") : grid.cells[i]}</span>
                </button>
              );
            })}
            <span className="cross-sum mono">= {grid.rowSums[r]}</span>
          </FragmentRow>
        ))}
        {grid.colSums.map((sum, c) => <span key={`c${c}`} className="cross-sum col mono">{sum}</span>)}
        <span />
      </div>

      {solved ? (
        <div className="match-done">
          <div className="match-done-title">{tries === 0 ? (ja ? "パーフェクト！" : "Perfect!") : (ja ? "とけた！" : "Solved!")}</div>
          <div className="match-done-line">{ja ? `次はレベル ${level + 1}` : `Next: level ${level + 1}`}</div>
          <button className="btn btn-primary match-again" onClick={() => load(level + 1)}>{ja ? "次のパズル ▶" : "Next puzzle ▶"}</button>
        </div>
      ) : (
        <div className="cross-pad">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫"].map((k) => (
            <button key={k} className={`cross-key mono${k === "⌫" ? " back" : ""}`} onClick={() => key(k)}>{k}</button>
          ))}
          <button className="cross-key check" onClick={() => check(vals)} disabled={grid.blanks.some((i) => !(vals[i] ?? "").length)}>{ja ? "チェック" : "Check"}</button>
        </div>
      )}
      {level > 1 && <button className="cm-reset" onClick={() => load(1)}>⏮ {ja ? "レベル1からやりなおす" : "Start again from level 1"}</button>}
    </div>
  );
}

/* grid rows are laid out by the parent's CSS grid; this just groups children */
function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/* ---------- ➕✖️ Cross Math ----------
   Crossword-style: tap an empty square, then a number from the tray (or
   drag one in). Every equation shows green the moment it holds and red when
   it doesn't, so a wrong line can be fixed at once. Solve all for the next
   level. */
const CROSSMATH_KEY = "sutraSprint.crossMathBest";
const CROSSMATH_AT = "sutraSprint.crossMathAt";  /* the level to resume on */
/* Hard keeps its own level and best, so Normal's record stays as it was */
const CROSSMATH_HARD_KEY = "sutraSprint.crossMathHardBest";
const CROSSMATH_HARD_AT = "sutraSprint.crossMathHardAt";
const CROSSMATH_MODE = "sutraSprint.crossMathMode";
const CM_INTRO: Record<number, [string, string]> = {
  3: ["Level 3: × joins in!", "レベル3：✖ が登場！"],
  4: ["Level 4: two frames, linked at the corner", "レベル4：2つのわくが角でつながる"],
  5: ["Level 5: ÷ joins in!", "レベル5：➗ が登場！"],
};

export function CrossMath({ lang, sound, celebrate }: Props) {
  const ja = lang === "ja";
  const [hard, setHard] = useState(false);
  const bestKey = hard ? CROSSMATH_HARD_KEY : CROSSMATH_KEY;
  const atKey = hard ? CROSSMATH_HARD_AT : CROSSMATH_AT;
  const build = (lv: number, shape?: string, avoid?: string, h = hard) => buildCrossMath(lv, shape, avoid, h);
  const [level, setLevel] = useState(1);
  const [p, setP] = useState<CrossMath | null>(null);
  const [filled, setFilled] = useState<(number | null)[]>([]);
  const [tray, setTray] = useState<number[]>([]);          /* numbers still to place */
  const [sel, setSel] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const [tries, setTries] = useState(0);
  const [best, setBest] = useState(() => readBest(CROSSMATH_KEY));
  const [popped, setPopped] = useState<number | null>(null);
  /* a number being dragged (from the tray, or from a square), and where the finger is */
  const [drag, setDrag] = useState<{ v: number; from: "tray" | number; x: number; y: number; over: number | null } | null>(null);
  const press = useRef<{ v: number; from: "tray" | number; x0: number; y0: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);

  function setup(g: CrossMath, lv: number, at = atKey) {
    setLevel(lv); setP(g);
    writeBest(at, lv);
    setFilled(g.cells.map((c) => (c && c.t === "num" && !c.blank ? c.v : null)));
    const t = [...g.blanks.map((i) => (g.cells[i] as { v: number }).v), ...g.decoys];
    for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
    setTray(t); setSel(g.blanks[0] ?? null); setSolved(false); setTries(0);
  }
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    /* random, so built after mount rather than during render (?cmshape=田 forces a shape for review) */
    let force: string | undefined;
    try { force = new URLSearchParams(window.location.search).get("cmshape") || undefined; } catch {}
    /* back on the level the player was on last time */
    let h = false;
    try { h = localStorage.getItem(CROSSMATH_MODE) === "hard"; } catch {}
    const lv = force ? 7 : h ? resumeLevel(CROSSMATH_HARD_AT, CROSSMATH_HARD_KEY) : resumeLevel(CROSSMATH_AT, CROSSMATH_KEY);
    if (h) { setHard(true); setBest(readBest(CROSSMATH_HARD_KEY)); }
    setup(build(lv, force, undefined, h), lv, h ? CROSSMATH_HARD_AT : CROSSMATH_AT);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /* Normal ⇄ Hard: each picks up on its own level */
  function switchMode(h: boolean) {
    if (h === hard) return;
    setHard(h);
    try { localStorage.setItem(CROSSMATH_MODE, h ? "hard" : "normal"); } catch {}
    const [at, bk] = h ? [CROSSMATH_HARD_AT, CROSSMATH_HARD_KEY] : [CROSSMATH_AT, CROSSMATH_KEY];
    const lv = resumeLevel(at, bk);
    setBest(readBest(bk));
    setup(build(lv, undefined, undefined, h), lv, at);
    sound.click();
  }

  /* 📐 the whole puzzle on one screen: the squares are sized so the board and
     every number under it fit between the header and the bottom bar. A tall
     board first drops the hint and slims the rest (.tight). On a small phone a
     narrow board then gets its numbers beside it (.side) and a wide one a
     single slim row on top (.mini). The tray keeps the
     height it has when full, so nothing moves as numbers are placed. */
  const rootRef = useRef<HTMLDivElement | null>(null);
  const introShown = !solved && !!(hard ? level === 1 : CM_INTRO[level]);
  const trayAll = p ? [...p.blanks.map((i) => (p.cells[i] as { v: number }).v), ...p.decoys] : [];
  const trayKey = trayAll.join();
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !p) return;
    const fit = () => {
      const grid = root.querySelector<HTMLElement>(".cm-grid"), board = root.querySelector<HTMLElement>(".cm-board"), under = root.querySelector<HTMLElement>(".cm-under");
      const main = root.closest("main");
      if (!grid || !board) return;
      const foot = document.querySelector<HTMLElement>(".footerbar");
      const bottom = foot && foot.offsetHeight ? foot.getBoundingClientRect().top : window.innerHeight;
      const measure = () => {
        const cs = getComputedStyle(board);
        const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
        const side = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
        const top = board.getBoundingClientRect().top + window.scrollY + (main?.scrollTop ?? 0);
        /* when solved, the "next" panel takes the tray's place: keep the size */
        const below = under ? under.offsetHeight + parseFloat(getComputedStyle(under).marginTop) : 0;
        const gap = 3;
        const beside = root.classList.contains("side");
        const byW = (Math.min(400, root.clientWidth) - (beside ? 128 : 0) - side - gap * (p.w - 1)) / p.w;
        const byH = (bottom - 8 - top - pad - (beside ? 4 : below) - gap * (p.h - 1)) / p.h;
        return { byW, cell: Math.floor(Math.min(byW, byH)) };
      };
      root.classList.remove("tight", "side", "mini");
      let m = measure();
      if (m.cell < Math.min(40, Math.floor(m.byW))) { root.classList.add("tight"); m = measure(); }
      if (m.cell < 34) {
        root.classList.add("mini"); m = measure();
        if (p.h > p.w && m.cell < 34) {
          root.classList.add("side");
          const beside = measure();
          if (beside.cell > m.cell) m = beside; else root.classList.remove("side");
        }
      }
      root.style.setProperty("--cm", `${Math.max(22, m.cell)}px`);
    };
    if (solved) return;
    fit();
    /* once more when the fonts are in, and whenever the screen changes */
    let on = true;
    document.fonts?.ready.then(() => { if (on) fit(); }).catch(() => {});
    window.addEventListener("resize", fit);
    return () => { on = false; window.removeEventListener("resize", fit); };
  }, [p, solved, introShown, ja]);

  /* solved: the "next puzzle" button is brought into view */
  useEffect(() => { if (solved) rootRef.current?.querySelector(".match-done")?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [solved]);

  if (!p) return <div className="rg" />;
  const lineOk = p.eqs.map((eq) => cmLineOk(p, filled, eq));
  /* each blank's state from the lines it sits on */
  const stateOf = (i: number): "" | "good" | "bad" => {
    if (filled[i] === null) return "";
    const lines = p.eqs.filter((eq) => eq[0] === i || eq[2] === i || eq[4] === i).map((eq) => lineOk[p.eqs.indexOf(eq)]);
    if (lines.some((l) => l === false)) return "bad";
    if (lines.some((l) => l === true)) return "good";
    return "";
  };

  function place(v: number, at = sel) {
    if (at === null || solved || !p || !p.blanks.includes(at)) return;
    const next = [...filled];
    const prev = next[at];
    next[at] = v;
    const t = [...tray]; t.splice(t.indexOf(v), 1); if (prev !== null) t.push(prev);
    commit(next, t, at);
  }
  /* a placed number dragged to another square: it moves there, and swaps with
     whatever was in that square */
  function moveCell(from: number, to: number) {
    if (solved || !p || from === to || !p.blanks.includes(to)) return;
    const next = [...filled];
    [next[from], next[to]] = [next[to], next[from]];
    commit(next, tray, to);
  }
  /* a placed number dragged off the board goes back to the tray */
  function unplace(i: number) {
    if (solved || !p || filled[i] === null) return;
    const next = [...filled]; const v = next[i]!; next[i] = null;
    setFilled(next); setTray([...tray, v]); setSel(i); sound.click();
  }
  function commit(next: (number | null)[], t: number[], at: number) {
    if (!p) return;
    setFilled(next); setTray(t); setPopped(at); setTimeout(() => setPopped((x) => (x === at ? null : x)), 350); sound.click();
    const empty = p.blanks.find((i) => next[i] === null);
    if (empty !== undefined) { setSel(empty); return; }
    if (cmSolved(p, next)) {
      setSolved(true); setSel(null); sound.stageClear(); haptic([15, 30, 15]);
      if (level > best) { writeBest(bestKey, level); setBest(level); }
      writeBest(atKey, level + 1);
      if (level % 3 === 0) celebrate();
    } else { setTries((n) => n + 1); sound.wrong(); haptic(30); setSel(null); }
  }
  function tapCell(i: number) {
    if (solved || !p || !p.blanks.includes(i)) return;
    if (filled[i] !== null) { const next = [...filled]; setTray([...tray, filled[i]!]); next[i] = null; setFilled(next); }
    setSel(i); sound.click();
  }
  /* Dragging works with a finger as well as a mouse (the browser's own drag and
     drop does not on phones). A press that barely moves is a tap. */
  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest("[data-cm]") as HTMLElement | null;
    return el ? Number(el.dataset.cm) : null;
  };
  function onDown(e: React.PointerEvent, v: number | null, from: "tray" | number) {
    if (solved || v === null) return;
    press.current = { v, from, x0: e.clientX, y0: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onMove(e: React.PointerEvent) {
    const pr = press.current;
    if (!pr) return;
    if (!pr.moved && Math.hypot(e.clientX - pr.x0, e.clientY - pr.y0) < 8) return;
    pr.moved = true;
    setDrag({ v: pr.v, from: pr.from, x: e.clientX, y: e.clientY, over: cellAt(e.clientX, e.clientY) });
  }
  function onUp(e: React.PointerEvent) {
    const pr = press.current;
    press.current = null;
    if (!pr || !pr.moved) return;          /* a tap: the click handler does it */
    skipClick.current = true;
    setDrag(null);
    const to = cellAt(e.clientX, e.clientY);
    if (pr.from === "tray") { if (to !== null) place(pr.v, to); }
    else if (to !== null) moveCell(pr.from, to);
    else unplace(pr.from);
  }
  function onCancel() { press.current = null; setDrag(null); }
  /* the click that follows a drag must not also count as a tap */
  const tapOnly = (fn: () => void) => () => { if (skipClick.current) { skipClick.current = false; return; } fn(); };
  function resetAll() { if (p) setup(p, level); }
  /* the shape's name, for the small label on the board */

  const intro = hard ? (level === 1 ? (["Hard: all four signs, big numbers, and decoys in the tray that fit nowhere!", "ハード：＋−×÷ぜんぶ、大きな数、どこにも入らないダミーの数字もあるよ！"] as [string, string]) : undefined) : CM_INTRO[level];
  return (
    <div className="rg cm" ref={rootRef}>
      <div className="cm-mode" role="radiogroup" aria-label={ja ? "むずかしさ" : "Difficulty"}>
        {([false, true] as const).map((h) => (
          <button key={String(h)} role="radio" aria-checked={hard === h} className={hard === h ? "on" : undefined} onClick={() => switchMode(h)}>
            {h ? (ja ? "🔥 ハード" : "🔥 Hard") : (ja ? "ノーマル" : "Normal")}
          </button>
        ))}
      </div>
      <div className="match-head">
        <div className="match-stat"><span className="match-stat-k">{ja ? "レベル" : "Level"}</span><span className="match-stat-v mono">{level}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "まちがい" : "Retries"}</span><span className="match-stat-v mono">{tries}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "ベスト" : "Best"}</span><span className="match-stat-v mono">{best ? `Lv.${best}` : "–"}</span></div>
      </div>
      {intro && !solved && <div className="cm-intro">✨ {ja ? intro[1] : intro[0]}</div>}

      <div className="cm-board">
        <div className="cm-grid" style={{ gridTemplateColumns: `repeat(${p.w}, var(--cm, 1fr))` }}>
          {p.cells.map((c, i) => {
            if (!c) return <span key={i} className="cm-empty" />;
            if (c.t === "op") return <span key={i} className="cm-op" data-op={c.o}><span>{c.o}</span></span>;
            if (c.t === "eq") return <span key={i} className="cm-eq"><span>=</span></span>;
            if (!c.blank) return <span key={i} className={`cm-num mono${c.v >= 100 ? " n3" : ""}`}>{c.v}</span>;
            const st = stateOf(i);
            return (
              <button key={i} data-cm={i} className={`cm-cell${(filled[i] ?? 0) >= 100 ? " n3" : ""}${sel === i ? " sel" : ""}${st ? ` ${st}` : ""}${solved ? " ok" : ""}${popped === i ? " pop" : ""}${drag?.over === i ? " drop" : ""}${drag?.from === i ? " lifted" : ""}`}
                onClick={tapOnly(() => tapCell(i))}
                onPointerDown={(e) => onDown(e, filled[i], i)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}
                aria-pressed={sel === i}
                aria-label={filled[i] === null ? (ja ? "空きマス" : "blank") : String(filled[i])}>
                <span className="mono">{filled[i] ?? ""}</span>
              </button>
            );
          })}
        </div>
      </div>

      {solved ? (
        <div className="match-done">
          <div className="match-done-title">{tries === 0 ? (ja ? "パーフェクト！" : "Perfect!") : (ja ? "とけた！" : "Solved!")}</div>
          <div className="match-done-line">{ja ? `次はレベル ${level + 1}` : `Next: level ${level + 1}`}</div>
          <button className="btn btn-primary match-again" onClick={() => setup(build(level + 1, undefined, p.shape), level + 1)}>{ja ? "次のパズル ▶" : "Next puzzle ▶"}</button>
        </div>
      ) : (
        <div className="cm-under">
          <div className="cm-tray" aria-label={ja ? "のこりの数字" : "Numbers left"}>
            {/* every number of the puzzle, unseen: holds the full tray's height */}
            <span className="cm-tray-hold" aria-hidden="true" key={trayKey}>{trayAll.map((v, k) => <i key={k} className="cm-tile mono">{v}</i>)}</span>
            <span className="cm-tray-now">
            {tray.map((v, k) => (
              <button key={`${v}-${k}`} className="cm-tile mono" onClick={tapOnly(() => place(v))}
                onPointerDown={(e) => onDown(e, v, "tray")} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}>{v}</button>
            ))}
            {p.blanks.every((i) => filled[i] !== null) && <span className="cm-tray-empty">{ja ? "赤いマスをタップして数字をもどそう" : "Tap a red square to take its number back"}</span>}
            </span>
          </div>
          <p className="match-hint">{ja ? "数字をマスにドラッグ、またはマスをえらんでから数字をタップ" : "Drag a number onto a square, or pick a square and tap a number"}</p>
          <div className="cm-resets">
            <button className="cm-reset" onClick={resetAll}>↺ {ja ? "はじめから" : "Reset"}</button>
            {level > 1 && <button className="cm-reset" onClick={() => setup(build(1), 1)}>⏮ {ja ? "レベル1からやりなおす" : "Start again from level 1"}</button>}
          </div>
        </div>
      )}
      {/* on the page itself: the screen's slide-in leaves a transform on the view,
          which would offset a fixed element inside it from the finger */}
      {drag && createPortal(<span className="cm-ghost mono" style={{ left: drag.x, top: drag.y }} aria-hidden="true">{drag.v}</span>, document.body)}
    </div>
  );
}
