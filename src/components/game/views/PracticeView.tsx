"use client";

import { QuestionVisual } from "../QuestionVisual";
import { DrawCircle } from "../DrawCircle";
import { DrawSquare } from "../DrawSquare";
import { fmt } from "../util";
import type { Mode } from "../util";
import type { UIDict } from "../i18n";
import { PASS_THRESHOLD, QUESTIONS_PER_STAGE, STAGE_COUNT } from "@/lib/game/topics";
import { monsterFor } from "../monsters";
import type { Lang, Problem, Topic } from "@/lib/game/topics";
import { useEffect, useRef, useState } from "react";

export function CountdownTimer({ timerMs, paused, midMs = 10000, lowMs = 5000 }:
  { timerMs: number; paused: boolean; midMs?: number; lowMs?: number }) {
  const [left, setLeft] = useState(timerMs);
  const startRef = useRef(0);
  const pausedAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (paused) pausedAtRef.current = Date.now();
    else if (pausedAtRef.current !== null) {
      startRef.current += Date.now() - pausedAtRef.current;
      pausedAtRef.current = null;
    }
  }, [paused]);

  useEffect(() => {
    startRef.current = Date.now();
    pausedAtRef.current = null;
    const id = setInterval(() => {
      if (pausedAtRef.current !== null) return;
      setLeft(Math.max(0, timerMs - (Date.now() - startRef.current)));
    }, 100);
    return () => clearInterval(id);
  }, [timerMs]);

  const secs = Math.ceil(left / 1000);
  const label = secs >= 60 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : `${secs}`;
  return (
    <div className={`timer-count${left <= lowMs ? " low" : left <= midMs ? " mid" : ""}`} aria-live="off">
      <span className="timer-count-icon" aria-hidden="true">⏱</span>
      <span className="timer-count-num mono">{label}</span>
    </div>
  );
}

export function PracticeView({
  topic,
  stageN,
  qIndex,
  correct,
  problem,
  mode,
  tileOptions,
  curSelection,
  tfShown,
  tfText,
  checkEnabled,
  marks,
  shakeQuestion,
  wrongFlash,
  shakeTile,
  streakPop,
  feedbackOk,
  eliminated,
  timerKey,
  timerMs,
  timerPaused,
  runs,
  runReady,
  swingAnim,
  isBoss,
  comboStreak,
  skinId,
  typeInputRef,
  practiceCardRef,
  onSelect,
  onInputChange,
  onCheck,
  onAddRun,
  lang,
  t,
}: {
  topic: Topic;
  stageN: number;
  qIndex: number;
  correct: number;
  problem: Problem;
  mode: Mode;
  tileOptions: number[];
  curSelection: number | boolean | null;
  tfShown: number;
  tfText?: string | null;
  checkEnabled: boolean;
  marks: (boolean | null)[];
  shakeQuestion: boolean;
  wrongFlash: boolean;
  shakeTile: boolean;
  streakPop: boolean;
  feedbackOk: boolean | null;
  eliminated: number[];
  timerKey: number;
  timerMs: number;
  timerPaused: boolean;
  runs: number;
  runReady: boolean;
  swingAnim: "hit" | "miss" | null;
  isBoss: boolean;
  comboStreak: number;
  skinId: string;
  typeInputRef: React.RefObject<HTMLInputElement | null>;
  practiceCardRef: React.RefObject<HTMLDivElement | null>;
  onSelect: (v: number | boolean) => void;
  onInputChange: (v: string) => void;
  onCheck: () => void;
  onAddRun: () => void;
  lang: Lang;
  t: UIDict;
}) {
  const comboTier = comboStreak >= 9 ? 3 : comboStreak >= 6 ? 2 : comboStreak >= 3 ? 1 : 0;
  /* once answered, the tiles say so themselves, like in the mini games: the
     right one turns green and bounces, a wrong pick turns purple and shakes */
  const tileMark = (o: number) => feedbackOk === null ? "" : o === problem.answer ? " tile-right" : curSelection === o ? " tile-wrong" : "";
  const modeTag = t.practice.modeTags[mode];
  const title = lang === "ja" ? topic.titleJa : topic.title;
  /* The stage is a battle: the monster has PASS_THRESHOLD hit points, each
     correct answer is one hit, a miss is the monster's turn. */
  const monster = monsterFor(topic.id, stageN, lang);
  const hp = Math.max(0, PASS_THRESHOLD - correct);
  const down = hp === 0;
  const ja = lang === "ja";

  return (
    <section className="view active">
      {/* Progress and the countdown stay pinned: on a phone the question and
          its options are taller than the viewport, and a timer you have to
          scroll back up to find is a timer you cannot play against. */}
      <div className="practice-hud">
        {/* A bar says how far in you are; these say how it is going. Five
            questions is few enough to show each one. */}
        <div className="q-pips" aria-hidden="true">
          {Array.from({ length: QUESTIONS_PER_STAGE }, (_, i) => {
            const mark = marks[i];
            const state = i === qIndex ? "now" : mark === true ? "hit" : mark === false ? "miss" : "todo";
            return <span key={i} className={`q-pip ${state}`} />;
          })}
        </div>
        <CountdownTimer key={timerKey} timerMs={timerMs} paused={timerPaused} />
      </div>
      <div className="topic-head" style={{ marginTop: 2 }}>
        <div className={`eyebrow-tag${isBoss ? " boss-tag" : ""}`}>{isBoss ? t.practice.bossStage : t.practice.stageOf(stageN, STAGE_COUNT)}</div>
        <h1>{title}</h1>
      </div>
      <div
        key={`b${qIndex}-${feedbackOk}`}
        className={`battle${isBoss ? " boss" : ""}${feedbackOk === true ? " hit" : feedbackOk === false ? " attack" : ""}${down ? " down" : ""}`}
      >
        <div className="battle-monster" aria-hidden="true">
          {monster.boss && <span className="battle-crown">👑</span>}
          <span className="battle-emoji">{monster.emoji}</span>
          {feedbackOk === true && <span className="battle-dmg">{down && correct > PASS_THRESHOLD ? (ja ? "ボーナス！" : "BONUS!") : "−1 💥"}</span>}
          {feedbackOk === false && <span className="battle-claw">💢</span>}
        </div>
        <div className="battle-info">
          <div className="battle-name">
            {monster.name}
            <span className="battle-state">
              {down ? (ja ? "たおした！ あとはボーナス" : "Defeated! Bonus hits now") : feedbackOk === false ? (ja ? "こうげきしてきた！" : "It attacks!") : ja ? "こうげきしよう！" : "Attack!"}
            </span>
          </div>
          <div className="battle-hp" role="img" aria-label={`HP ${hp} / ${PASS_THRESHOLD}`}>
            {Array.from({ length: PASS_THRESHOLD }, (_, i) => <span key={i} className={i < hp ? "on" : ""} />)}
            <b className="mono">HP {hp}/{PASS_THRESHOLD}</b>
          </div>
        </div>
      </div>
      {/* Marking a tile green is invisible to a screen reader; this says it. */}
      <div className="sr-only" role="status" aria-live="polite">
        {feedbackOk === null
          ? `${t.practice.question} ${qIndex + 1} / ${QUESTIONS_PER_STAGE}. ${problem.prompt}`
          : feedbackOk
            ? t.practice.correct
            : t.practice.incorrect}
      </div>
      <div
        key={qIndex}
        className={`practice-card${isBoss ? " boss-card" : ""}${feedbackOk === true ? " correct-glow" : feedbackOk === false ? " wrong-glow" : ""}`}
        ref={practiceCardRef}
      >
        <div className="practice-meta">
          <span>{t.practice.question} {qIndex + 1} / {QUESTIONS_PER_STAGE}</span>
          <span className={`streak-flame${streakPop ? " pop" : ""}${correct >= 3 ? " combo3" : ""}`}>🔥 {correct}</span>
          {comboTier > 0 && <span className="combo-badge">×{comboTier + 1}</span>}
        </div>
        <div className="mode-eyebrow">{modeTag}</div>
        {mode === "draw" && problem.draw && (
          <>
            <div className="question verify-ask">
              {problem.draw.shape === "square"
                ? (lang === "ja" ? `1〜9の段の表で、数字和が ${problem.draw.t} のマスをぜんぶタップしよう。` : `In the 1 to 9 tables, tap every box whose Digit Sum is ${problem.draw.t}.`)
                : (lang === "ja" ? `${problem.draw.t}の段の数字和を、9点の円に順番につなごう。` : `Join the Digit Sums of the table of ${problem.draw.t} on the 9-Point Circle, in order.`)}
            </div>
            {problem.draw.shape === "square"
              ? <DrawSquare key={qIndex} t={problem.draw.t} lang={lang} hint={problem.draw.hint ?? true} onDone={(ok) => onSelect(ok ? problem.answer : -1)} />
              : <DrawCircle key={qIndex} t={problem.draw.t} lang={lang} hint={problem.draw.hint ?? true} onDone={(ok) => onSelect(ok ? problem.answer : -1)} />}
          </>
        )}
        {mode !== "truefalse" && mode !== "draw" && (
          <div className={`question mono${shakeQuestion ? " shake" : ""}`}>{problem.prompt} = ?</div>
        )}
        {mode === "truefalse" && (
          <div className={`question mono${shakeQuestion ? " shake" : ""}${problem.verify ? " verify-ask" : ""}`}>
            {problem.verify && (lang === "ja" ? "答えが正しいか、数字和でたしかめよう。" : "Verify if the answer is correct.")}
          </div>
        )}
        {problem.visual && <QuestionVisual v={problem.visual} />}

        {mode === "type" && (
          <input
            ref={typeInputRef}
            className={`answer-input${wrongFlash ? " wrong-flash" : ""}`}
            inputMode="numeric"
            placeholder="?"
            autoComplete="off"
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && checkEnabled) onCheck(); }}
          />
        )}
        {mode === "choice" && (
          <div className="tile-grid">
            {tileOptions.map((o, i) => (
              <button
                key={o}
                className={`choice-tile${curSelection === o ? " picked" : ""}${curSelection === o && shakeTile ? " shake-tile" : ""}${eliminated.includes(o) ? " eliminated" : ""}${tileMark(o)}`}
                style={{ "--chars": fmt(o).length } as React.CSSProperties}
                disabled={eliminated.includes(o)}
                onClick={() => onSelect(o)}
              >
                <span className="tile-num">{fmt(o)}</span>
                <span className="tile-key" aria-hidden="true">{i + 1}</span>
              </button>
            ))}
          </div>
        )}
        {mode === "target" && (
          <div className="tile-grid cols-3">
            {tileOptions.map((o, i) => (
              <button
                key={o}
                className={`target-tile${curSelection === o ? " picked" : ""}${curSelection === o && shakeTile ? " shake-tile" : ""}${eliminated.includes(o) ? " eliminated" : ""}${tileMark(o)}`}
                style={{ "--chars": fmt(o).length } as React.CSSProperties}
                disabled={eliminated.includes(o)}
                onClick={() => onSelect(o)}
              >
                <span className="tile-num">{fmt(o)}</span>
                <span className="tile-key" aria-hidden="true">{i + 1}</span>
              </button>
            ))}
          </div>
        )}
        {mode === "balloon" && (
          <div className="balloon-grid">
            {tileOptions.map((o, i) => (
              <button
                key={o}
                className={`balloon-tile${curSelection === o ? " picked" : ""}${curSelection === o && shakeTile ? " shake-tile" : ""}${eliminated.includes(o) ? " eliminated" : ""}`}
                style={{ "--chars": fmt(o).length } as React.CSSProperties}
                disabled={eliminated.includes(o)}
                onClick={() => onSelect(o)}
              >
                <span className="balloon-body">{fmt(o)}</span>
                <span className="tile-key" aria-hidden="true">{i + 1}</span>
                <span className="balloon-string" />
              </button>
            ))}
          </div>
        )}
        {mode === "numberline" && (
          <div className="numberline-wrap">
            <div className="numberline-track" />
            <div className="numberline-dots">
              {[...tileOptions].sort((a, b) => a - b).map((o) => (
                <button
                  key={o}
                  className={`numberline-dot${curSelection === o ? " picked" : ""}${curSelection === o && shakeTile ? " shake-tile" : ""}${eliminated.includes(o) ? " eliminated" : ""}`}
                  disabled={eliminated.includes(o)}
                  onClick={() => onSelect(o)}
                >
                  <span className="numberline-dot-label">{fmt(o)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {mode === "arcade" && (
          <div className={`arcade-board skin-${skinId}${swingAnim ? ` swing-${swingAnim}` : ""}`}>
            <div className="scoreboard">
              <span className="scoreboard-label">{t.practice.runs}</span>
              <span className="scoreboard-runs mono">{runs}</span>
              {runReady ? (
                <button className="scoreboard-addrun" onClick={onAddRun}>{t.practice.scoreIt}</button>
              ) : (
                <span className="scoreboard-bat">⚾</span>
              )}
            </div>
            <div className="ballfield">
              <div className={`batter${swingAnim === "hit" ? " swing-hit" : swingAnim === "miss" ? " swing-miss" : ""}`}>
                <span className="batter-bat">🏏</span>
                <span className="batter-fig">🧍</span>
              </div>
              {swingAnim === "hit" && <div className="hit-ball">⚾</div>}
            </div>
            <div className="diamond-tile-grid">
              {tileOptions.map((o) => (
                <button
                  key={o}
                  className={`ball-tile${curSelection === o ? " picked" : ""}${curSelection === o && shakeTile ? " shake-tile" : ""}`}
                  onClick={() => onSelect(o)}
                >
                  {fmt(o)}
                </button>
              ))}
            </div>
            {swingAnim === "hit" && <div className="homerun-fx">{t.practice.homeRun}</div>}
            {swingAnim === "miss" && <div className="strike-fx">{t.practice.strike}</div>}
          </div>
        )}
        {mode === "catch" && (
          <div className={`catch-field skin-${skinId}`}>
            {tileOptions.map((o, i) => (
              <button
                key={o}
                className={`catch-tile${curSelection === o ? " picked" : ""}${curSelection === o && shakeTile ? " shake-tile" : ""}${eliminated.includes(o) ? " eliminated" : ""}`}
                /* A fixed slot per answer (3 lanes × rows), each tile bobbing inside
                   its own slot — no tile can hide behind another or leave the field.
                   Negative delays start them at different heights. */
                style={(() => {
                  const n = tileOptions.length, cols = Math.min(3, n), rows = Math.ceil(n / cols);
                  const H = 236, size = rows > 1 ? 64 : 78, band = (H - 12) / rows;
                  return ({
                    "--size": `${size}px`,
                    "--chars": fmt(o).length,
                    "--left": `calc(${(100 / cols) * ((i % cols) + 0.5)}% - ${size / 2}px)`,
                    "--top": `${6 + Math.floor(i / cols) * band}px`,
                    "--travel": `${Math.max(8, band - size - 10)}px`,
                    "--dur": `${2.2 + (i % 3) * 0.4}s`,
                    "--delay": `${-(i * 0.7 + 0.2)}s`,
                  }) as React.CSSProperties;
                })()}
                disabled={eliminated.includes(o)}
                onClick={() => onSelect(o)}
              >
                <span className="tile-num">{fmt(o)}</span>
              </button>
            ))}
          </div>
        )}
        {mode === "truefalse" && (
          <>
            <div className="tf-equation mono">{problem.prompt} = {tfText ?? fmt(tfShown)}</div>
            <div className="tf-row">
              <button
                className={`tf-btn${curSelection === true ? " picked true" : ""}${curSelection === true && shakeTile ? " shake-tile" : ""}`}
                onClick={() => onSelect(true)}
              >
                <span className="ic"><b className="maru">◯</b></span>{t.practice.true}
              </button>
              <button
                className={`tf-btn${curSelection === false ? " picked false" : ""}${curSelection === false && shakeTile ? " shake-tile" : ""}`}
                onClick={() => onSelect(false)}
              >
                <span className="ic"><b className="batsu">✕</b></span>{t.practice.false}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
