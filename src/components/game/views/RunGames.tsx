"use client";

import { useEffect, useRef, useState } from "react";
import { RunResults } from "./RunResults";
import { SpeedPick, bestKeyAt, useSpeed, type Speed } from "./SpeedPick";
import { track } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";
import { EmojiArt, Sprite } from "../Art";
import { useRoomPoll } from "../useRoomPoll";
import { fmt, haptic } from "../util";
import type { useSound } from "../useSound";
import {
  raceCreateAction, raceJoinAction, raceRoomAction, raceStartAction, raceAnswerAction,
} from "@/lib/actions/game-actions";
import type { RaceRoomView } from "@/lib/game/raceOnline";
import { joinErrorText, roomLink } from "@/lib/game/party";
import {
  raceQuestion, RACE_ROOM_MAX, type RoomLevel,
  buildChoiceRound, runnerWindowMs, runnerPoints, racePlace, raceLevel, rivalProgress, RACE_GOAL, RACE_LEVELS, type ChoiceRound,
} from "@/lib/game/minigames";

type Sound = ReturnType<typeof useSound>;
type Props = { lang: "en" | "ja"; sound: Sound; celebrate: () => void; };

function readBest(key: string) {
  try { return Number(localStorage.getItem(key) || 0); } catch { return 0; }
}
function writeBest(key: string, v: number) {
  try { localStorage.setItem(key, String(v)); } catch {}
}

/* The three answer buttons both games use. */
export function Answers({ round, onPick, picked, disabled }: {
  round: ChoiceRound; onPick: (v: number) => void; picked: number | null; disabled: boolean;
}) {
  return (
    <div className="rg-answers">
      {round.options.map((o) => (
        <button
          key={o}
          className={`rg-ans mono${picked === o ? (o === round.answer ? " right" : " wrong") : ""}`}
          onClick={() => onPick(o)}
          disabled={disabled}
        >
          {fmt(o)}
        </button>
      ))}
    </div>
  );
}

/* ---------- Math Runner ----------
   The boy runs through the fields; a rock, log or cactus comes at him. Tap the
   right answer and he sprints and jumps it. A wrong tap — or no tap before it
   arrives — trips him and costs a heart.

   Everything moves at ONE world speed, driven from a single animation frame:
   the ground, trees, hills and the obstacle all scroll by the same distance
   (scaled for parallax), so the obstacle sits on the ground instead of sliding
   over it. A right answer raises the target speed and the real speed eases up
   to it, so the sprint is smooth rather than a jump cut. Only transforms are
   written per frame — nothing that triggers layout. */
const OBSTACLES = ["🪨", "🪵", "🌵", "🦔", "🧱"];
const RUNNER_KEY = "sutraSprint.runnerBest";
/* Kept outside the components: they are only ever called from event handlers
   and animation frames, never during render. */
const clock = () => performance.now();
const randomObstacle = () => OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)];
/* one half of the scrolling tree line; drawn twice so the loop is seamless */
const TREES = ["🌳", "🌲", "🌳", "🌷", "🌲", "🌳"];
/* background tile widths in px — must match the CSS background-size */
const CLOUD_TILE = 360, HILL_TILE = 340, GROUND_TILE = 88;
const OBS_HALF = 20;

type RunState = "approach" | "cleared" | "wrong" | "crashed";

export function RunnerGame({ lang, sound, celebrate }: Props) {
  const ja = lang === "ja";
  const { speed, rate, at: speedAt, choose } = useSpeed("runner");
  const [phase, setPhase] = useState<"ready" | "run" | "over">("ready");
  const [round, setRound] = useState<ChoiceRound | null>(null);
  const [obs, setObs] = useState(OBSTACLES[0]);
  const [picked, setPicked] = useState<number | null>(null);
  const [anim, setAnim] = useState<"run" | "jump" | "trip">("run");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [pop, setPop] = useState<{ k: number; text: string } | null>(null);

  const sceneRef = useRef<HTMLDivElement | null>(null);
  const obsRef = useRef<HTMLDivElement | null>(null);
  const cloudsRef = useRef<HTMLDivElement | null>(null);
  const hillsRef = useRef<HTMLDivElement | null>(null);
  const treesRef = useRef<HTMLDivElement | null>(null);
  const groundRef = useRef<HTMLDivElement | null>(null);
  const s = useRef({
    raf: 0, last: 0, world: 0, v: 0, target: 0, base: 0, obsX: 0,
    state: "approach" as RunState, jumped: false, over: false,
    streak: 0, lives: 3, score: 0, timer: 0 as unknown as ReturnType<typeof setTimeout>,
  });

  function stopAll() {
    cancelAnimationFrame(s.current.raf);
    clearTimeout(s.current.timer);
  }
  useEffect(() => () => stopAll(), []);

  const width = () => sceneRef.current?.clientWidth ?? 360;
  const boyX = () => width() * 0.14 + 32;
  const tx = (el: HTMLElement | null, x: number) => { if (el) el.style.transform = `translate3d(${x}px,0,0)`; };

  function spawn() {
    const st = s.current;
    const w = width();
    st.obsX = w + OBS_HALF + 10;
    st.state = "approach"; st.jumped = false;
    /* the answer window is the time the obstacle takes to reach him */
    st.base = (st.obsX - boyX()) / (runnerWindowMs(st.streak) / rate.current / 1000);
    st.target = st.base;
    setRound(buildChoiceRound(st.streak));
    setObs(randomObstacle());
    setPicked(null); setAnim("run");
  }

  function frame(now: number) {
    const st = s.current;
    if (st.over) return;
    const dt = Math.min(0.1, (now - st.last) / 1000);
    st.last = now;
    /* ease toward the target speed; stopping (a trip) is much quicker */
    const k = st.target < st.v ? 14 : 4;
    st.v += (st.target - st.v) * Math.min(1, dt * k);
    const d = st.v * dt;
    st.world += d;
    st.obsX -= d;

    tx(cloudsRef.current, -((st.world * 0.08) % CLOUD_TILE));
    tx(hillsRef.current, -((st.world * 0.3) % HILL_TILE));
    const treeTile = (treesRef.current?.firstElementChild as HTMLElement | null)?.offsetWidth || width();
    tx(treesRef.current, -((st.world * 0.6) % treeTile));
    tx(groundRef.current, -(st.world % GROUND_TILE));
    tx(obsRef.current, st.obsX - OBS_HALF);

    const gap = st.obsX - boyX();
    if (st.state === "cleared" && !st.jumped && gap <= st.v * 0.3) {
      /* the jump peaks ~0.3 s in — start it so the peak is over the obstacle */
      st.jumped = true; setAnim("jump"); sound.hit();
    }
    if ((st.state === "approach" || st.state === "wrong") && gap <= OBS_HALF + 4) crash();
    if (st.state === "cleared" && st.obsX < -OBS_HALF * 3) spawn();

    st.raf = requestAnimationFrame(frame);
  }

  function crash() {
    const st = s.current;
    st.state = "crashed";
    st.target = 0; st.v *= 0.25;
    setAnim("trip"); sound.wrong(); haptic(40);
    st.streak = 0; setStreak(0);
    st.lives -= 1; setLives(st.lives);
    st.timer = setTimeout(() => {
      if (st.lives <= 0) { end(); return; }
      spawn();
    }, 900);
  }

  function pick(v: number) {
    const st = s.current;
    if (!round || st.state !== "approach" || phase !== "run") return;
    setPicked(v);
    if (v !== round.answer) {
      /* the obstacle rushes in and he trips on it */
      st.state = "wrong"; st.target = st.base * 2.2;
      return;
    }
    st.state = "cleared";
    st.target = st.base * 2.4;
    st.streak += 1; setStreak(st.streak);
    const pts = runnerPoints(st.streak);
    st.score += pts; setScore(st.score);
    setPop({ k: st.score, text: `+${pts}` });
    sound.correct(); haptic(12);
   
    if (st.streak % 10 === 0) celebrate();
  }

  function start() {
    stopAll();
    const st = s.current;
    st.streak = 0; st.lives = 3; st.score = 0; st.over = false;
    setStreak(0); setLives(3); setScore(0); setNewBest(false);
    setBest(readBest(bestKeyAt(RUNNER_KEY, speedAt.current)));
    setPhase("run");
    spawn();
    st.v = st.base;
    st.last = clock();
    st.raf = requestAnimationFrame(frame);
  }

  function end() {
    stopAll();
    s.current.over = true;
    const sc = s.current.score;
    const prev = readBest(bestKeyAt(RUNNER_KEY, speedAt.current));
    if (sc > prev) { writeBest(bestKeyAt(RUNNER_KEY, speedAt.current), sc); setBest(sc); setNewBest(true); celebrate(); }
    else setBest(prev);
    setPhase("over");
  }

  /* start at the speed tapped (Play again keeps the last one) */
  function play(sp: Speed) { choose(sp); start(); }

  return (
    <div className="rg">
      <div className="match-head">
        <div className="match-stat"><span className="match-stat-k">{ja ? "スコア" : "Score"}</span><span className="match-stat-v mono">{score}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "れんぞく" : "Streak"}</span><span className="match-stat-v mono">{streak > 1 ? `×${streak}` : "–"}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "ライフ" : "Lives"}</span><span className="match-stat-v">{"❤️".repeat(Math.max(0, lives))}{"🖤".repeat(3 - Math.max(0, lives))}</span></div>
      </div>

      <div className="run-scene" ref={sceneRef}>
        <div className="run-sun" aria-hidden="true" />
        <div className="run-clouds" ref={cloudsRef} aria-hidden="true" />
        <div className="run-hills" ref={hillsRef} aria-hidden="true" />
        <div className="run-trees" ref={treesRef} aria-hidden="true">
          {[0, 1].map((h) => <span key={h}>{TREES.map((t, i) => <b key={i}>{t}</b>)}</span>)}
        </div>
        <div className="run-ground" ref={groundRef} aria-hidden="true" />
        <div className={`run-boy ${phase === "run" ? anim : "idle"}`} aria-hidden="true">
          <Sprite id="hero-run" />
        </div>
        {phase === "run" && <div className="run-obs" ref={obsRef} aria-hidden="true">{obs}</div>}
        {pop && phase === "run" && <div key={pop.k} className="run-pop mono">{pop.text}</div>}
        {phase === "run" && round && (
          <div className="run-q mono" aria-live="polite">{round.prompt} = ?</div>
        )}
        {phase === "ready" && (
          <div className="rg-card">
            <div className="rg-card-title">{ja ? "🏃 計算ランナー" : "🏃 Math Runner"}</div>
            <p className="rg-card-sub">{ja ? "じゃまものが来る前に答えをタップしてジャンプ！まちがえるところぶよ。" : "Tap the answer before the obstacle reaches you and you jump it. Miss and you trip!"}</p>
            <SpeedPick speed={speed} ja={ja} onPick={play} />
          </div>
        )}
        {phase === "over" && <RunResults game="runner" score={score} prevBest={best} newBest={newBest} lang={lang} onAgain={start} />}
        {phase === "over" && (
          <div className="rg-card">
            <div className="rg-card-title">{newBest && score > 0 ? (ja ? "自己ベスト更新！" : "New best!") : (ja ? "ゴール！" : "Run over!")}</div>
            <div className="match-done-line mono">{score} {ja ? "点" : "pts"} · {ja ? "ベスト" : "best"} {best}</div>
            <SpeedPick speed={speed} ja={ja} onPick={play} />
          </div>
        )}
      </div>

      {phase === "run" && round && (
        <Answers round={round} onPick={pick} picked={picked} disabled={anim === "trip" || picked !== null} />
      )}
      {phase === "run" && <p className="match-hint">{ja ? "正しい答えでジャンプ！" : "Right answer = jump!"}</p>}
    </div>
  );
}

/* ---------- Math Race ----------
   A three-lane road race against two CPU rivals. The sums stay easy at every
   level; what changes is the rivals — slow at Lv1, a real race by Lv4. The
   boy only moves when you answer; RACE_GOAL right answers crosses the line,
   and a wrong one makes him stumble for a moment. Coming 1st unlocks the
   next level. */
const RACE_UNLOCK_KEY = "sutraSprint.raceUnlocked";
/* highest level won — the Games shelf card shows it */
const RACE_WON_KEY = "sutraSprint.raceBest";
const raceBestKey = (lv: number) => `sutraSprint.raceBest.L${lv}`;

function CpuRace({ lang, sound, celebrate, onOnline }: Props & { onOnline: () => void }) {
  const ja = lang === "ja";
  const [phase, setPhase] = useState<"ready" | "count" | "race" | "over">("ready");
  const [sceneIdx, setSceneIdx] = useState(0);
  const startedOnce = useRef(false);
  const scene = RACE_SCENES[sceneIdx];
  const [unlocked, setUnlocked] = useState(() => Math.max(1, readBest(RACE_UNLOCK_KEY)));
  const [lvId, setLvId] = useState(() => Math.max(1, readBest(RACE_UNLOCK_KEY)));
  const [count, setCount] = useState(3);
  const [round, setRound] = useState<ChoiceRound | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [stumble, setStumble] = useState(false);
  const [done, setDone] = useState(0);
  const [livePlace, setLivePlace] = useState(1);
  const [result, setResult] = useState<{ secs: number; place: number; best: boolean; unlockedNext: boolean } | null>(null);
  const [best, setBest] = useState(0);
  const level = raceLevel(lvId);

  const rivalRefs = useRef<(HTMLDivElement | null)[]>([]);
  /* the progress bar's rival markers, moved in the same frame as the runners */
  const markerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  /* a burst behind the player and a comic word on each answer */
  const [dash, setDash] = useState<{ k: number; word: string; ok: boolean } | null>(null);
  const dashK = useRef(0);
  const timeRef = useRef<HTMLSpanElement | null>(null);
  const s = useRef({ raf: 0, t0: 0, done: 0, streak: 0, over: false, timer: 0 as unknown as ReturnType<typeof setTimeout>, place: 1, lv: 1 });

  function stopAll() {
    cancelAnimationFrame(s.current.raf);
    clearTimeout(s.current.timer);
  }
  useEffect(() => () => stopAll(), []);

  /* bottom offset for a runner at progress p (0 start, 1 finish) */
  const at = (p: number) => `calc(${4 + Math.min(1, p) * 80}%)`;

  function tick(now: number) {
    const st = s.current;
    if (st.over) return;
    const secs = (now - st.t0) / 1000;
    const lv = raceLevel(st.lv);
    const mine = st.done / RACE_GOAL;
    let ahead = 0;
    lv.rivals.forEach((r, i) => {
      const p = rivalProgress(r, secs, i + st.lv);
      if (p > mine) ahead++;
      const el = rivalRefs.current[i];
      if (el) el.style.bottom = at(p);
      const mk = markerRefs.current[i];
      if (mk) mk.style.left = `${Math.min(1, p) * 100}%`;
    });
    if (timeRef.current) timeRef.current.textContent = secs.toFixed(1);
    const place = 1 + ahead;
    if (place !== st.place) { st.place = place; setLivePlace(place); }
    st.raf = requestAnimationFrame(tick);
  }

  function start(lv = lvId) {
    stopAll();
    if (startedOnce.current) setSceneIdx(nextScene);   /* the first race keeps the stadium */
    startedOnce.current = true;
    const st = s.current;
    st.done = 0; st.streak = 0; st.over = false; st.place = 1; st.lv = lv;
    setLvId(lv);
    setDone(0); setResult(null); setPicked(null); setStumble(false); setLivePlace(1);
    setBest(readBest(raceBestKey(lv)));
    rivalRefs.current.forEach((el) => { if (el) el.style.bottom = at(0); });
    setPhase("count"); setCount(3);
    let c = 3;
    const step = () => {
      c -= 1;
      if (c > 0) { setCount(c); sound.click(); st.timer = setTimeout(step, 700); return; }
      setPhase("race"); sound.levelUp();
      setRound(buildChoiceRound(0));
      st.t0 = clock();
      st.raf = requestAnimationFrame(tick);
    };
    sound.click();
    st.timer = setTimeout(step, 700);
  }

  function pick(v: number) {
    const st = s.current;
    if (!round || stumble || phase !== "race" || st.over) return;
    setPicked(v);
    if (v !== round.answer) {
      setStumble(true); sound.wrong(); haptic(34); st.streak = 0;
      setDash({ k: ++dashK.current, word: ja ? "あわわ！" : "Oops!", ok: false });
      st.timer = setTimeout(() => { setStumble(false); setPicked(null); setRound(buildChoiceRound(st.streak)); }, 800);
      return;
    }
    sound.correct(); haptic(12);
    st.done += 1; st.streak += 1; setDone(st.done);
    const words = ja ? ["ダッシュ！", "いけー！", "ぐんぐん！", "ビュン！"] : ["DASH!", "GO GO!", "ZOOM!", "WHOOSH!"];
    setDash({ k: ++dashK.current, word: words[st.done % words.length], ok: true });
    if (st.done >= RACE_GOAL) { finish(); return; }
    st.timer = setTimeout(() => { setPicked(null); setRound(buildChoiceRound(st.streak)); }, 180);
  }

  function finish() {
    const st = s.current;
    st.over = true;
    cancelAnimationFrame(st.raf);
    const secs = Math.round(((clock() - st.t0) / 1000) * 10) / 10;
    const lv = raceLevel(st.lv);
    const place = racePlace(lv, secs);
    track("game_end", { game: "race", score: secs, unit: "secs", level: lv.id, place, won: place === 1 });
    const prev = readBest(raceBestKey(lv.id));
    const isBest = prev === 0 || secs < prev;
    if (isBest) { writeBest(raceBestKey(lv.id), secs); setBest(secs); } else setBest(prev);
    let unlockedNext = false;
    if (place === 1) {
      celebrate();
      if (lv.id > readBest(RACE_WON_KEY)) writeBest(RACE_WON_KEY, lv.id);
      const nextId = lv.id + 1;
      if (nextId <= RACE_LEVELS.length && nextId > unlocked) {
        writeBest(RACE_UNLOCK_KEY, nextId); setUnlocked(nextId); unlockedNext = true;
      }
    }
    setResult({ secs, place, best: isBest, unlockedNext });
    setPhase("over");
  }

  const medal = ["🥇", "🥈", "🥉"];
  const placeTxt = (p: number) => (ja ? `${p}位` : ["1st", "2nd", "3rd"][p - 1]);
  const hasNext = lvId < RACE_LEVELS.length && lvId + 1 <= unlocked;
  const rivalNames = level.rivals.map((r) => (ja ? r.nameJa : r.name)).join(ja ? "と" : " and ");

  return (
    <div className="rg">
      <div className="match-head">
        <div className="match-stat"><span className="match-stat-k">{ja ? "順位" : "Place"}</span><span className="match-stat-v rg-nowrap">{phase === "race" ? `${medal[livePlace - 1]} ${placeTxt(livePlace)}` : "–"}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "のこり" : "To go"} · Lv.{level.id}</span><span className="match-stat-v mono">{RACE_GOAL - done}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "タイム" : "Time"}</span><span className="match-stat-v mono"><span ref={timeRef}>0.0</span>s</span></div>
      </div>

      <div className={`race-track r3d scene-${scene.id}${phase === "race" ? " moving" : ""}`} style={sceneVars(scene)}>
        {/* the stadium: sky, mountains, a stand full of fans, and a road that
            runs away from you in perspective */}
        <div className="r3d-sky" aria-hidden="true">
          <span className="r3d-cloud c1">{scene.cloud}</span><span className="r3d-cloud c2">{scene.cloud}</span>
          <span className="r3d-mtn m1" /><span className="r3d-mtn m2" /><span className="r3d-mtn m3" />
          <span className="r3d-stand"><i>🧒👧👦🧑👩👨👧🧒</i><i>👦🧑👧👨🧒👩👦👧</i></span>
          <span className="r3d-trees">{scene.side}</span>
          <span className="r3d-arch"><b>GOAL</b></span>
        </div>
        <div className="race-progress" aria-hidden="true">
          <span className="race-progress-bar"><i style={{ width: `${(done / RACE_GOAL) * 100}%` }} /></span>
          <span className="race-progress-flag">🏁</span>
          {level.rivals.map((r, i) => (
            <span key={r.id} className="race-mark rival" ref={(el) => { markerRefs.current[i] = el; }} style={{ left: "0%" }}><EmojiArt e={r.emoji} /></span>
          ))}
          <span className="race-mark me" style={{ left: `${(done / RACE_GOAL) * 100}%` }}>{ja ? "きみ" : "YOU"}</span>
        </div>
        {dash && <span key={dash.k} className={`race-sfx${dash.ok ? "" : " bad"}`} aria-hidden="true">{dash.word}</span>}
        <div className="race-road">
          <div className="race-finish" aria-hidden="true"><span>GOAL</span></div>
          <div className="race-lane" style={{ left: "16.6%" }}>
            <div className="race-runner rival" ref={(el) => { rivalRefs.current[0] = el; }} style={{ bottom: at(0) }}>
              <span className="race-emoji"><EmojiArt e={level.rivals[0].emoji} /></span>
              <span className="race-name">{ja ? level.rivals[0].nameJa : level.rivals[0].name}</span>
            </div>
          </div>
          <div className="race-lane" style={{ left: "50%" }}>
            <div className={`race-runner me${stumble ? " stumble" : ""}`} style={{ bottom: at(done / RACE_GOAL) }}>
              {dash?.ok && <span key={dash.k} className="race-boost" aria-hidden="true" />}
              <span className="race-boy"><Sprite id="hero" /></span>
              <span className="race-name you">{ja ? "きみ" : "You"}</span>
            </div>
          </div>
          <div className="race-lane" style={{ left: "83.3%" }}>
            <div className="race-runner rival" ref={(el) => { rivalRefs.current[1] = el; }} style={{ bottom: at(0) }}>
              <span className="race-emoji"><EmojiArt e={level.rivals[1].emoji} /></span>
              <span className="race-name">{ja ? level.rivals[1].nameJa : level.rivals[1].name}</span>
            </div>
          </div>
        </div>

        {phase === "count" && <div key={count} className="race-count mono">{count}</div>}
        {phase === "ready" && (
          <div className="rg-card">
            <div className="rg-card-title">{ja ? "🏁 計算レース" : "🏁 Math Race"}</div>
            <p className="rg-card-sub">
              {ja
                ? `正解でダッシュ！${RACE_GOAL}問正解でゴール。レベルが上がるとライバルが速くなるよ。`
                : `Every right answer is a dash. ${RACE_GOAL} to the finish. Higher levels have faster rivals.`}
            </p>
            <div className="race-levels">
              {RACE_LEVELS.map((l) => {
                const locked = l.id > unlocked;
                return (
                  <button key={l.id} className={`race-lvbtn${l.id === lvId ? " on" : ""}${locked ? " locked" : ""}`}
                    disabled={locked} onClick={() => setLvId(l.id)} aria-pressed={l.id === lvId}>
                    <span className="race-lvbtn-emo">{locked ? "🔒" : <><EmojiArt e={l.rivals[0].emoji} /><EmojiArt e={l.rivals[1].emoji} /></>}</span>
                    <span className="race-lvbtn-name">Lv.{l.id}</span>
                    <span className="race-lvbtn-sub">{ja ? l.nameJa : l.name}</span>
                  </button>
                );
              })}
            </div>
            <p className="race-vs">{ja ? `ライバル：${rivalNames}` : `Rivals: ${rivalNames}`}</p>
            <button className="btn btn-primary" onClick={() => start()}>{ja ? "よーい、スタート！" : "Ready, set, go!"}</button>
            <button className="btn race-online-btn" onClick={onOnline}>🌐 {ja ? "友だちとオンライン対戦" : "Race friends online"}</button>
          </div>
        )}
        {phase === "over" && result && (
          <div className="rg-card">
            <div className="rg-card-medal">{medal[result.place - 1]}</div>
            <div className="rg-card-title">
              {result.place === 1 ? (ja ? "1位でゴール！" : "You won!") : ja ? `${result.place}位でゴール！` : `${placeTxt(result.place)} place!`}
            </div>
            <div className="match-done-line mono">
              Lv.{level.id} · {result.secs}s · {result.best ? (ja ? "ベストタイム！" : "best time!") : `${ja ? "ベスト" : "best"} ${best}s`}
            </div>
            {result.unlockedNext && (
              <div className="race-unlock">{ja ? `🔓 Lv.${lvId + 1} がひらいた！` : `🔓 Lv.${lvId + 1} unlocked!`}</div>
            )}
            {result.place > 1 && (
              <div className="race-unlock soft">{ja ? "1位になると次のレベルがひらくよ" : "Come 1st to unlock the next level"}</div>
            )}
            <div className="race-over-btns">
              <button className="btn" onClick={() => start()}>{ja ? "もう一回" : "Race again"}</button>
              {hasNext && <button className="btn btn-primary" onClick={() => start(lvId + 1)}>{ja ? `Lv.${lvId + 1} へ ▶` : `Lv.${lvId + 1} ▶`}</button>}
              <button className="btn" onClick={() => setPhase("ready")}>{ja ? "レベル" : "Levels"}</button>
            </div>
          </div>
        )}
      </div>

      {phase === "race" && round && (
        <>
          <div className="race-q mono">{round.prompt} = ?</div>
          <Answers round={round} onPick={pick} picked={picked} disabled={stumble} />
        </>
      )}
    </div>
  );
}

/* ---------- Math Race: the mode switch ----------
   vs CPU (levels) or online with friends. A shared link (?rr=CODE) opens
   straight into the online room. */
export function RaceGame(props: Props & { guest: boolean; onNeedAccount: () => void; joinCode: string | null; onJoined: () => void }) {
  const [mode, setMode] = useState<"cpu" | "online">(props.joinCode ? "online" : "cpu");
  if (mode === "online") {
    return <OnlineRace {...props} onBack={() => setMode("cpu")} />;
  }
  return (
    <CpuRace {...props} onOnline={() => {
      if (props.guest) { props.onNeedAccount(); return; }
      setMode("online");
    }} />
  );
}

/* ---------- race scenery ----------
   Every new race is run somewhere new: the sky, the ground, the hills, the
   road and its kerbs, and what lines the track all change together. */
type RaceScene = { id: string; sky: [string, string]; ground: [string, string]; hills: [string, string, string]; road: string; kerb: string; cloud: string; side: string; sideL: string; sideR: string };
const RACE_SCENES: RaceScene[] = [
  { id: "stadium", sky: ["#5fb4ff", "#c8ecff"], ground: ["#7cc85e", "#69b84c"], hills: ["#6f8fb8", "#5d7ca6", "#7c9cc4"], road: "#5d6068", kerb: "#e8443a", cloud: "☁️", side: "🌳🌲🌳", sideL: "🌳🌷🌲🌼🌳", sideR: "🌲🌻🌳🌷🌲" },
  { id: "beach", sky: ["#3fb6f2", "#bfeeff"], ground: ["#f3d58a", "#e6be62"], hills: ["#2bb3c9", "#1e9db5", "#4fc9d9"], road: "#6a6d74", kerb: "#ff9f1c", cloud: "☁️", side: "🌴⛱️🌴", sideL: "🌴🐚⛱️🦀🌴", sideR: "🌴🏄🌴🐚⛱️" },
  { id: "snow", sky: ["#8eaad3", "#e8f1fb"], ground: ["#f6f9fd", "#d9e5f2"], hills: ["#c3d2e6", "#aebfd8", "#d4e0ef"], road: "#4b515c", kerb: "#3e7cc9", cloud: "❄️", side: "🌲⛄🌲", sideL: "🌲⛄🌲❄️🌲", sideR: "☃️🌲❄️🌲⛄" },
  { id: "desert", sky: ["#ffa65c", "#ffe2a8"], ground: ["#e9b96e", "#d39a4b"], hills: ["#c97b4a", "#b5683a", "#d98e5b"], road: "#7b6a58", kerb: "#c0392b", cloud: "☀️", side: "🌵🐪🌵", sideL: "🌵🦂🌵🐪🌵", sideR: "🐪🌵🏜️🌵🦎" },
  { id: "night", sky: ["#121838", "#3b2f72"], ground: ["#2c5a3c", "#1d412b"], hills: ["#262a55", "#1f2249", "#30356a"], road: "#34373f", kerb: "#ff4fd8", cloud: "🌙", side: "🏙️🎡🏙️", sideL: "🏮🌃🏮✨🏮", sideR: "✨🏮🌃🏮✨" },
  { id: "sakura", sky: ["#ffb3d1", "#ffe6f0"], ground: ["#a3d47c", "#87bf62"], hills: ["#b48fd0", "#9d78bd", "#c7a6df"], road: "#5d6068", kerb: "#ff6fa3", cloud: "🌸", side: "🌸⛩️🌸", sideL: "🌸🗻🌸⛩️🌸", sideR: "⛩️🌸🎎🌸🌸" },
];
const sceneVars = (sc: RaceScene) => ({
  "--sky1": sc.sky[0], "--sky2": sc.sky[1], "--gr1": sc.ground[0], "--gr2": sc.ground[1],
  "--h1": sc.hills[0], "--h2": sc.hills[1], "--h3": sc.hills[2], "--road": sc.road, "--kerb": sc.kerb,
}) as React.CSSProperties;
/* split into whole emoji (⛱️ is two code points) */
const glyphs = (s: string) => Array.from(new Intl.Segmenter().segment(s), (g) => g.segment);
/* a different scene from the last one */
const nextScene = (cur: number) => (cur + 1 + Math.floor(Math.random() * (RACE_SCENES.length - 1))) % RACE_SCENES.length;

const TRACK_LANES = 6;   /* runners drawn on the online road before it shows only the leaders + you */
const FRIEND_AVATARS = ["🐶", "🐱", "🐼", "🦁", "🐰", "🦊", "🐸", "🐨", "🐯", "🐵", "🐧", "🐹"];

/* a race with friends: the mode sets how hard the sums are */
const RACE_MODES: [icon: string, en: string, ja: string][] = [["🐢", "Easy", "やさしい"], ["🐇", "Normal", "ふつう"], ["🐆", "Hard", "むずかしい"]];
function RaceModes({ level, ja, busy, onPick }: { level: RoomLevel | null; ja: boolean; busy: boolean; onPick: (lv: RoomLevel) => void }) {
  return (
    <div className="party-mode-list race-modes">
      {RACE_MODES.map(([icon, en, mja], i) => (
        <button key={en} className={`party-mode-opt${level === i ? " last" : ""}`} disabled={busy} onClick={() => onPick(i as RoomLevel)}>
          <i aria-hidden="true">{icon}</i><span>{ja ? mja : en}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Math Race: online ----------
   2–50 friends, one room code, the same sums for everyone. The room is polled
   once a second — like online tic-tac-toe, no socket needed; your own runner
   moves the instant you answer and the server confirms it. */
function OnlineRace({ lang, sound, celebrate, joinCode, onJoined, onBack }: Props & {
  joinCode: string | null; onJoined: () => void; onBack: () => void;
}) {
  const ja = lang === "ja";
  const [room, setRoom] = useState<RaceRoomView | null>(null);
  const [code, setCode] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [myDone, setMyDone] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [stumble, setStumble] = useState(false);
  const [now, setNow] = useState(0);
  /* the host's pick, used when the race starts; until then the room's own mode */
  const [pickedLevel, setLevel] = useState<RoomLevel | null>(null);
  const level = pickedLevel ?? room?.level ?? 1;
  const offset = useRef(0);
  const round = useRef(-1);
  const celebrated = useRef(-1);
  const stumbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Every room update goes through here: line the clock up with the server
     and, on a new round, reset our own runner. */
  function take(v: RaceRoomView) {
    offset.current = v.now - Date.now();
    if (v.round !== round.current) {
      round.current = v.round;
      setMyDone(0); setPicked(null); setStumble(false);
    }
    const mine = v.players.find((p) => p.me);
    /* never step backwards, but accept the server's count if it is ahead */
    if (mine) setMyDone((d) => Math.max(d, mine.done));
    setRoom(v);
  }

  async function create(lv: RoomLevel) {
    setBusy(true); setNote(null); setLevel(lv);
    try { take(await raceCreateAction(lv)); } catch { setNote(ja ? "部屋を作れませんでした" : "Could not make a room"); }
    setBusy(false);
  }
  async function join(c: string) {
    setBusy(true); setNote(null);
    try {
      const res = await raceJoinAction(c);
      if ("error" in res && res.redirect && res.redirect !== "race") { window.location.assign(roomLink(res.redirect, c)); return; }
      if ("error" in res) setNote(joinErrorText(res.error, ja)); else take(res);
    } catch { setNote(ja ? "参加できませんでした" : "Could not join"); }
    setBusy(false);
  }
  async function startRace() {
    if (!room) return;
    setBusy(true);
    try { const res = await raceStartAction(room.code, level); if ("error" in res) setNote(res.error); else { setNote(null); take(res); } } catch {}
    setBusy(false);
  }

  /* A shared link joins straight away. */
  const joinedRef = useRef(false);
  useEffect(() => {
    if (!joinCode || joinedRef.current) return;
    joinedRef.current = true;
    onJoined();
    void (async () => {
      try {
        const res = await raceJoinAction(joinCode);
        if ("error" in res) setNote(res.error); else take(res);
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinCode]);

  /* Poll the room; tick a local clock for the countdown and timer. */
  const roomCode = room?.code;
  /* a late poll must not bring a room back after Leave (useRoomPoll's alive) */
  useRoomPoll(roomCode, async (alive) => {
    const r = await raceRoomAction(roomCode!);
    if (alive() && r) take(r);
    return r ? `${r.status}|${r.players.length}` : null;
  }, () => (room?.status === "lobby" ? 2000 : room?.status === "done" ? 2500 : 1000),
  () => room?.status === "lobby" || room?.status === "done");
  useEffect(() => {
    if (!roomCode) return;
    const tick = setInterval(() => setNow(Date.now() + offset.current), 100);
    return () => clearInterval(tick);
  }, [roomCode]);
  useEffect(() => () => { if (stumbleTimer.current) clearTimeout(stumbleTimer.current); }, []);

  async function share() {
    if (!room) return;
    const url = `${SITE_URL}/?rr=${room.code}`;
    try { if (navigator.share) { await navigator.share({ title: "VedAnk Sprint", text: ja ? "計算レースで勝負しよう！" : "Race me in Math Race!", url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); setNote(ja ? "リンクをコピーしました" : "Link copied"); } catch {}
  }

  /* status, derived from the local clock so the countdown flips on time */
  const status = !room ? null
    : room.status === "countdown" && room.startAt !== null && now >= room.startAt ? "racing" : room.status;
  const goal = room?.goal ?? RACE_GOAL;
  const iFinished = myDone >= goal;
  const q = room && status === "racing" && !iFinished ? raceQuestion(room.seed, myDone, room.level) : null;

  async function pick(v: number) {
    if (!room || !q || stumble || picked !== null) return;
    setPicked(v);
    if (v !== q.answer) {
      setStumble(true); sound.wrong(); haptic(34);
      stumbleTimer.current = setTimeout(() => { setStumble(false); setPicked(null); }, 800);
      return;
    }
    sound.correct(); haptic(12);
    const idx = myDone;
    setMyDone(idx + 1);
    setTimeout(() => setPicked(null), 150);
    try { const res = await raceAnswerAction(room.code, idx, v); if (!("error" in res)) take(res); } catch {}
  }

  const at = (p: number) => `calc(${4 + Math.min(1, p) * 80}%)`;
  const medal = ["🥇", "🥈", "🥉", "4️⃣"];
  /* standings: finished first by time, then by how far along */
  const ranked = room ? [...room.players].sort((a, b) =>
    (a.finishMs ?? Infinity) - (b.finishMs ?? Infinity) || b.done - a.done) : [];
  const placeOf = (key: string) => ranked.findIndex((p) => p.key === key) + 1;
  const me = room?.players.find((p) => p.me);
  const elapsed = room?.startAt && now > room.startAt ? (now - room.startAt) / 1000 : 0;

  /* celebrate a win once per round */
  useEffect(() => {
    if (status === "done" && room && me && placeOf(me.key) === 1 && celebrated.current !== room.round) {
      celebrated.current = room.round;
      celebrate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, room?.round]);

  /* ---- no room yet: make one or type a code ---- */
  if (!room) {
    return (
      <div className="rg">
        <div className="race-online-menu">
          <div className="rg-card-title">🌐 {ja ? "オンライン計算レース" : "Online Math Race"}</div>
          <p className="rg-card-sub">
            {ja ? `2〜${RACE_ROOM_MAX}人で同じ問題を解いて競争！部屋を作ってコードを友だちに送ろう。`
                : `2–${RACE_ROOM_MAX} friends, the same sums, one race. Make a room and send your friends the code.`}
          </p>
          <span className="party-mode-ask">{ja ? "モードをえらんで部屋を作る" : "Pick a mode and make a room"}</span>
          <RaceModes level={null} ja={ja} busy={busy} onPick={create} />
          <div className="race-join">
            <input className="race-join-input mono" value={code} maxLength={4} placeholder={ja ? "コード" : "CODE"}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} onKeyDown={(e) => { if (e.key === "Enter" && code.length === 4) join(code); }} enterKeyHint="go" aria-label={ja ? "部屋のコード" : "Room code"} />
            <button className="btn btn-join" onClick={() => join(code)} disabled={busy || code.length !== 4}>{ja ? "参加 ▶" : "Join ▶"}</button>
          </div>
          {note && <p className="race-note">{note}</p>}
          <button className="btn btn-ghost" onClick={onBack}>← {ja ? "CPUとレース" : "Race the CPU"}</button>
        </div>
      </div>
    );
  }

  /* Up to 6 racers each get a lane. Past that the road would be too narrow,
     so it shows the top 5 and you; the standings list has everyone. Lanes
     follow join order among those shown, sliding over when the set changes. */
  /* every player sees the same place, and each rematch (new seed) moves it */
  const oScene = RACE_SCENES[room.seed % RACE_SCENES.length];
  const n = room.players.length;
  const crowd = n > TRACK_LANES;
  const shownKeys = new Set(crowd ? ranked.slice(0, TRACK_LANES - 1).map((p) => p.key).concat(me ? [me.key] : []) : room.players.map((p) => p.key));
  const shown = room.players.filter((p) => shownKeys.has(p.key));
  const lanes = shown.length;
  const laneLeft = (i: number) => `${((i + 0.5) / lanes) * 100}%`;
  const placeLabel = (pl: number) => medal[pl - 1] ?? (ja ? `${pl}位` : `#${pl}`);

  return (
    <div className="rg">
      <div className="match-head">
        <div className="match-stat"><span className="match-stat-k">{ja ? "順位" : "Place"}</span>
          <span className="match-stat-v rg-nowrap">{me && status !== "lobby" && status !== "countdown" ? placeLabel(placeOf(me.key)) : "–"}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "のこり" : "To go"}</span><span className="match-stat-v mono">{goal - myDone}</span></div>
        <div className="match-stat"><span className="match-stat-k">{ja ? "タイム" : "Time"}</span><span className="match-stat-v mono">{elapsed.toFixed(1)}s</span></div>
      </div>

      <div className={`race-track scene-${oScene.id}${status === "racing" ? " moving" : ""}`} style={sceneVars(oScene)}>
        <div className="race-side left" aria-hidden="true">{glyphs(oScene.sideL).map((c, i) => <span key={i}>{c}<br /></span>)}</div>
        <div className="race-road lanes-custom">
          <div className="race-finish" aria-hidden="true"><span>GOAL</span></div>
          {Array.from({ length: lanes - 1 }, (_, i) => (
            <div key={i} className="race-divider" style={{ left: `${((i + 1) / lanes) * 100}%` }} aria-hidden="true" />
          ))}
          {shown.map((p, i) => {
            const done = p.me ? myDone : p.done;
            const idx = room.players.indexOf(p);
            return (
              <div key={p.key} className="race-lane" style={{ left: laneLeft(i) }}>
                <div className={`race-runner online${p.me ? " me" : ""}${p.me && stumble ? " stumble" : ""}`} style={{ bottom: at(done / goal) }}>
                  {p.me
                    ? <span className="race-boy"><Sprite id="hero" /></span>
                    : <span className="race-emoji">{FRIEND_AVATARS[idx % FRIEND_AVATARS.length]}</span>}
                  <span className={`race-name${p.me ? " you" : ""}`}>{crowd && status !== "lobby" ? `${placeLabel(placeOf(p.key))} ` : ""}{p.me ? (ja ? "きみ" : "You") : p.name}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="race-side right" aria-hidden="true">{glyphs(oScene.sideR).map((c, i) => <span key={i}>{c}<br /></span>)}</div>
        {crowd && status !== "lobby" && <span className="race-crowd">👥 {n}{ja ? "人" : ""}</span>}

        {status === "countdown" && room.startAt !== null && (
          <div key={Math.ceil((room.startAt - now) / 1000)} className="race-count mono">{Math.max(1, Math.ceil((room.startAt - now) / 1000))}</div>
        )}

        {status === "lobby" && (
          <div className="rg-card race-room-card">
            <div className="rg-card-title">{ja ? "部屋のコード" : "Room code"}</div>
            <div className="race-code mono">{room.code}</div>
            <button className="btn" onClick={share}>🔗 {ja ? "友だちに送る" : "Send to friends"}</button>
            <ul className="race-players">
              <li className="race-count-row">{ja ? `参加 ${n}人` : `${n} in the room`}</li>
              {room.players.map((p, i) => (
                <li key={p.key}>{p.me ? "🧒" : FRIEND_AVATARS[i % FRIEND_AVATARS.length]} {p.me ? (ja ? `${p.name}（きみ）` : `${p.name} (you)`) : p.name}{p.host ? " 👑" : ""}</li>
              ))}
              {n < RACE_ROOM_MAX && <li className="race-wait">{ja ? "友だちを待っています…" : "Waiting for friends…"}</li>}
            </ul>
            {room.isHost && <RaceModes level={level} ja={ja} busy={busy} onPick={setLevel} />}
            {room.isHost
              ? <button className="btn btn-primary" onClick={startRace} disabled={busy || n < 2}>{n < 2 ? (ja ? "2人以上でスタート" : "Needs 2 racers") : (ja ? "よーい、スタート！" : "Start the race!")}</button>
              : <p className="race-note">{ja ? "ホストがスタートするのを待っています" : "Waiting for the host to start"}</p>}
            {note && <p className="race-note">{note}</p>}
          </div>
        )}

        {(status === "done" || (status === "racing" && iFinished)) && (
          <div className="rg-card race-room-card">
            {me && <div className="rg-card-medal">{placeLabel(placeOf(me.key))}</div>}
            <div className="rg-card-title">
              {status === "done"
                ? (me && placeOf(me.key) === 1 ? (ja ? "1位！きみの勝ち！" : "You won!") : (ja ? "レース終了！" : "Race over!"))
                : (ja ? "ゴール！みんなを待っています…" : "Finished! Waiting for the others…")}
            </div>
            <ol className="race-results">
              {ranked.map((p) => (
                <li key={p.key} className={p.me ? "me" : ""}>
                  <span>{p.me ? (ja ? "きみ" : "You") : p.name}</span>
                  <span className="mono">{p.finishMs !== null ? `${(p.finishMs / 1000).toFixed(1)}s` : `${p.done}/${goal}`}</span>
                </li>
              ))}
            </ol>
            {status === "done" && room.isHost && <RaceModes level={level} ja={ja} busy={busy} onPick={setLevel} />}
            {status === "done" && (room.isHost
              ? <button className="btn btn-primary" onClick={startRace} disabled={busy}>{ja ? "もう一回レース" : "Race again"}</button>
              : <p className="race-note">{ja ? "ホストが次のレースを始めるのを待っています" : "Waiting for the host to start the next race"}</p>)}
          </div>
        )}
      </div>

      {q && (
        <>
          <div className="race-q mono">{q.prompt} = ?</div>
          <Answers round={q} onPick={pick} picked={picked} disabled={stumble} />
        </>
      )}
      <div className="race-online-foot">
        <span className="mono">{ja ? "部屋" : "Room"} {room.code}{status !== "lobby" && ` · ${RACE_MODES[room.level][ja ? 2 : 1]}`}</span>
        <button className="btn btn-ghost" onClick={() => { setRoom(null); onBack(); }}>{ja ? "退出" : "Leave"}</button>
      </div>
    </div>
  );
}
