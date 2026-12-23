"use client";

import { useEffect, useRef, useState } from "react";
import { haptic } from "../util";
import type { useSound } from "../useSound";
import { track } from "@/lib/analytics";
import { SLIDE_MODES, SLIDE_PATTERNS, faceOf, mixTray, slide, slideDone, slideLine, type SlideKind, type SlideMode, type SlidePattern } from "@/lib/game/slide";

type Sound = ReturnType<typeof useSound>;
type Best = { moves: number; secs: number };

/* ---------- 🧱 Slide Blocks ----------
   The rules are in lib/game/slide.ts. Pressing a block pushes it (and any
   between it and the gap) toward the gap, so a tap and a swipe both work. */
const bestKey = (k: SlideKind, m: SlideMode) => `sutraSprint.slide.${k}.${m}`;
const LAST_KEY = "sutraSprint.slide.last";
/* solved puzzles in all: the number on the game's card */
const SOLVED_KEY = "sutraSprint.slideSolved";
const clock = () => Date.now();
const anyOf = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
function readBest(k: SlideKind, m: SlideMode): Best | null {
  try { const v = JSON.parse(localStorage.getItem(bestKey(k, m)) || "null"); return v && v.moves > 0 ? v : null; } catch { return null; }
}
const clockText = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

/* the black part of a face: the whole block, or one corner triangle */
const CORNER: Record<string, string> = { "#": "0,0 100,0 100,100 0,100", q: "0,0 100,0 0,100", w: "0,0 100,0 100,100", a: "0,0 0,100 100,100", s: "100,0 100,100 0,100" };
function Face({ f }: { f: string }) {
  return CORNER[f] ? <svg className="sb-face" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points={CORNER[f]} /></svg> : null;
}
export function PatternArt({ p, size }: { p: SlidePattern; size: number }) {
  const n = p.rows.length;
  return (
    <svg className="sb-goal" width={size} height={size} viewBox={`0 0 ${n * 100} ${n * 100}`} aria-hidden="true">
      <rect width={n * 100} height={n * 100} className="wood" />
      {p.rows.join("").split("").map((f, i) => CORNER[f] && (
        <polygon key={i} transform={`translate(${(i % n) * 100} ${Math.floor(i / n) * 100})`} points={CORNER[f]} />
      ))}
      {Array.from({ length: n - 1 }, (_, i) => <path key={i} d={`M${(i + 1) * 100} 0V${n * 100}M0 ${(i + 1) * 100}H${n * 100}`} />)}
    </svg>
  );
}

export function SlideBlocks({ lang, sound, celebrate }: { lang: "en" | "ja"; sound: Sound; celebrate: () => void }) {
  const ja = lang === "ja";
  const [phase, setPhase] = useState<"ready" | "play" | "done">("ready");
  const [kind, setKind] = useState<SlideKind>("numbers");
  const [mode, setMode] = useState<SlideMode>(() => {
    try { const v = Number(localStorage.getItem(LAST_KEY) ?? 0); return v === 1 || v === 2 ? v : 0; } catch { return 0; }
  });
  const [pattern, setPattern] = useState<SlidePattern | null>(null);
  const [first, setFirst] = useState<number[]>([]);      /* the tray as mixed, for Start over */
  const [tray, setTray] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [secs, setSecs] = useState(0);
  const [best, setBest] = useState<Best | null>(null);
  const [newBest, setNewBest] = useState(false);
  const startedAt = useRef(0);
  const n = SLIDE_MODES[mode].n;

  /* the clock starts with the first slide */
  const running = phase === "play" && moves > 0;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSecs(Math.floor((clock() - startedAt.current) / 1000)), 500);
    return () => clearInterval(id);
  }, [running]);

  function start(k: SlideKind, m: SlideMode) {
    const size = SLIDE_MODES[m].n;
    const p = k === "pattern" ? anyOf(SLIDE_PATTERNS[size].filter((x) => x.id !== pattern?.id)) : null;
    const t = mixTray(size, SLIDE_MODES[m].mix, p);
    try { localStorage.setItem(LAST_KEY, String(m)); } catch {}
    setKind(k); setMode(m); setPattern(p); setFirst(t); setTray(t);
    setMoves(0); setSecs(0); setNewBest(false); setBest(readBest(k, m));
    setPhase("play");
  }
  function restart() { setTray(first); setMoves(0); setSecs(0); sound.click(); }

  function push(at: number) {
    if (phase !== "play") return;
    const line = slideLine(tray, n, at);
    if (!line.length) return;
    if (moves === 0) startedAt.current = clock();
    const next = slide(tray, n, at), count = moves + line.length;
    setTray(next); setMoves(count);
    sound.click(); haptic(8);
    if (!slideDone(next, pattern)) return;
    const took = Math.max(1, Math.round((clock() - startedAt.current) / 1000));
    const old = readBest(kind, mode);
    const better = !old || count < old.moves || (count === old.moves && took < old.secs);
    setSecs(took); setNewBest(better); setPhase("done");
    if (better) setBest({ moves: count, secs: took });
    try {
      if (better) localStorage.setItem(bestKey(kind, mode), JSON.stringify({ moves: count, secs: took }));
      localStorage.setItem(SOLVED_KEY, String(Number(localStorage.getItem(SOLVED_KEY) || 0) + 1));
    } catch {}
    track("game_end", { game: "slide", score: count, unit: "moves", secs: took, level: mode, new_best: better });
    sound.levelUp(); haptic(30); celebrate();
  }

  if (phase === "ready") {
    return (
      <div className="rg slide-blocks">
        <div className="sb-menu">
          <div className="rg-card-title">{ja ? "🧱 スライドブロック" : "🧱 Slide Blocks"}</div>
          <p className="rg-card-sub">{ja ? "ブロックをすべらせてならべよう。持ち上げるのはなし！" : "Slide the blocks into place. No lifting them out!"}</p>
          <div className="sb-kinds">
            {(["numbers", "pattern"] as const).map((k) => (
              <button key={k} className={`sb-kind${kind === k ? " on" : ""}`} aria-pressed={kind === k} onClick={() => { setKind(k); sound.click(); }}>
                {k === "numbers"
                  ? <span className="sb-mini" aria-hidden="true">{[1, 2, 3, 4, 5, 6, 7, 8].map((v) => <i key={v}>{v}</i>)}</span>
                  : <PatternArt p={SLIDE_PATTERNS[4][1]} size={72} />}
                <b>{k === "numbers" ? (ja ? "すうじ" : "Numbers") : (ja ? "もよう" : "Pattern")}</b>
                <small>{k === "numbers" ? (ja ? "1から じゅんばんに" : "In order from 1") : (ja ? "見本と同じ絵に" : "Copy the picture")}</small>
              </button>
            ))}
          </div>
          <span className="party-mode-ask">{ja ? "モードをえらんでスタート" : "Pick a mode to start"}</span>
          <div className="party-mode-list">
            {SLIDE_MODES.map((m, i) => (
              <button key={m.en} className={`party-mode-opt${mode === i ? " last" : ""}`} onClick={() => start(kind, i as SlideMode)}>
                <i aria-hidden="true">{m.icon}</i><span>{ja ? m.ja : m.en}</span><small>{m.n}×{m.n}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const done = phase === "done";
  return (
    <div className="rg slide-blocks">
      <div className="match-head">
        <div className="match-stat"><span className="match-stat-k">{ja ? "手数" : "Moves"}</span><span className="match-stat-v mono">{moves}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "タイム" : "Time"}</span><span className="match-stat-v mono">{clockText(secs)}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "最少手数" : "Fewest"}</span><span className="match-stat-v mono">{best ? best.moves : "–"}</span></div>
      </div>

      {!done && (
        <div className="sb-target">
          {pattern
            ? <><PatternArt p={pattern} size={84} /><span><small>{ja ? "見本" : "Make this"}</small><b>{ja ? pattern.ja : pattern.en}</b></span></>
            : <span><small>{ja ? "目標" : "Goal"}</small><b>{ja ? `1から${n * n - 1}まで じゅんばんに` : `1 to ${n * n - 1} in order`}</b></span>}
        </div>
      )}

      <div className={`sb-tray n${n}${done ? " done" : ""}`} role="group" aria-label={ja ? "ブロックのトレイ" : "Block tray"}>
        <div className="sb-floor">
          {/* drawn by block, not by square, so each one glides to its new place */}
          {Array.from({ length: n * n }, (_, i) => i + 1).map((b) => {
            const extra = b === n * n;             /* the block that was lifted out */
            if (extra && !(done && pattern)) return null;
            const at = extra ? n * n - 1 : tray.indexOf(b);
            const f = pattern ? faceOf(pattern, b) : "";
            return (
              <button key={b} className={`sb-block${extra ? " drop" : ""}`} disabled={done}
                style={{ width: `${100 / n}%`, height: `${100 / n}%`, transform: `translate(${(at % n) * 100}%,${Math.floor(at / n) * 100}%)` }}
                onPointerDown={(e) => { e.preventDefault(); push(at); }}
                onClick={(e) => { if (e.detail === 0) push(at); }}
                aria-label={pattern ? (ja ? `${Math.floor(at / n) + 1}だん目 ${at % n + 1}れつ目のブロック` : `Block at row ${Math.floor(at / n) + 1}, column ${at % n + 1}`) : String(b)}>
                <span className="sb-top">{pattern ? <Face f={f} /> : <b>{b}</b>}</span>
              </button>
            );
          })}
        </div>
      </div>

      {done ? (
        <div className="match-done">
          <div className="match-done-title">{newBest ? (ja ? "最少記録！" : "Fewest yet!") : (ja ? "できた！" : "Solved!")}</div>
          <div className="match-done-line mono">{ja ? `${moves}手 · ${clockText(secs)}` : `${moves} moves · ${clockText(secs)}`}</div>
          <button className="btn btn-primary match-again" onClick={() => start(kind, mode)}>{ja ? "つぎのパズル" : "Next puzzle"}</button>
          <button className="btn btn-ghost" onClick={() => setPhase("ready")}>{ja ? "モードをかえる" : "Change mode"}</button>
        </div>
      ) : (
        <>
          <p className="match-hint">{ja ? "👆 あいている所にむかってブロックをおそう" : "👆 Push a block toward the gap"}</p>
          <div className="sb-tools">
            <button className="btn" onClick={restart} disabled={moves === 0}>↺ {ja ? "はじめから" : "Start over"}</button>
            <button className="btn" onClick={() => setPhase("ready")}>{ja ? "モードをかえる" : "Change mode"}</button>
          </div>
        </>
      )}
    </div>
  );
}
