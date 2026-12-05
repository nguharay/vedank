"use client";

/* 🎵 Christmas music for the season: "Jingle Bells" (a traditional tune, 1857)
   played by the browser itself on soft bells and a little bass, so there is
   no audio file to download. On by default on the menus: browsers allow no
   sound before the first tap, so it starts on that tap. Turning it off is
   remembered on this phone, and so is the app's own sound switch. It stops
   in a game and when the app goes to the background. */

const NOTE: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99,
};
/* the chorus, as [note, beats] */
const A: [string, number][] = [["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", 0.5], ["E5", 4]];
const TUNE: [string, number][] = [
  ...A,
  ["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", 0.5], ["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5],
  ["E5", 1], ["D5", 1], ["D5", 1], ["E5", 1], ["D5", 2], ["G5", 2],
  ...A,
  ["F5", 1], ["F5", 1], ["F5", 1], ["F5", 1], ["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5],
  ["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1], ["C5", 4],
];
/* one chord root per bar (4 beats), bass on beats 1 and 3 */
const BASS: [string, string][] = [
  ["C3", "G3"], ["C3", "G3"], ["C3", "G3"], ["C3", "G3"], ["F3", "C3"], ["C3", "G3"], ["G3", "D3"], ["G3", "B3"],
  ["C3", "G3"], ["C3", "G3"], ["C3", "G3"], ["C3", "G3"], ["F3", "C3"], ["C3", "G3"], ["G3", "D3"], ["C3", "G3"],
];
const BEAT = 0.3;                       /* seconds */
const LOOP_BEATS = 64 + 4;              /* the tune, then a bar's rest */

const PREF_KEY = "sutraSprint.xmasMusic";      /* "off" once the player stops it */
const SOUND_KEY = "sutraSprint.soundOn";        /* the app's sound switch (useSound) */
let ctx: AudioContext | null = null, master: GainNode | null = null;
let armed = false;                              /* the menus want music */
let timer: ReturnType<typeof setInterval> | null = null;
let loopAt = 0;
const listeners = new Set<(on: boolean) => void>();

function bell(c: AudioContext, out: AudioNode, f: number, t: number, len: number) {
  for (const [mul, g, type] of [[1, 0.5, "sine"], [2, 0.16, "sine"], [3, 0.06, "triangle"]] as const) {
    const o = c.createOscillator(), v = c.createGain();
    o.type = type; o.frequency.value = f * mul;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.008);
    v.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.35, len * 1.4));
    o.connect(v); v.connect(out); o.start(t); o.stop(t + Math.max(0.4, len * 1.5));
  }
}
function bass(c: AudioContext, out: AudioNode, f: number, t: number) {
  const o = c.createOscillator(), v = c.createGain();
  o.type = "triangle"; o.frequency.value = f;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.35, t + 0.01);
  v.gain.exponentialRampToValueAtTime(0.0001, t + BEAT * 1.8);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + BEAT * 2);
}
/* a sleigh-bell shake: a short burst of bright noise */
let noise: AudioBuffer | null = null;
function jingle(c: AudioContext, out: AudioNode, t: number) {
  if (!noise) { noise = c.createBuffer(1, c.sampleRate * 0.12, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
  const s = c.createBufferSource(), hp = c.createBiquadFilter(), v = c.createGain();
  s.buffer = noise; hp.type = "highpass"; hp.frequency.value = 6000; v.gain.value = 0.12;
  s.connect(hp); hp.connect(v); v.connect(out); s.start(t);
}

function scheduleLoop(c: AudioContext, out: AudioNode, t0: number) {
  let b = 0;
  for (const [n, len] of TUNE) { bell(c, out, NOTE[n], t0 + b * BEAT, len * BEAT); b += len; }
  BASS.forEach(([r, f], bar) => { bass(c, out, NOTE[r], t0 + bar * 4 * BEAT); bass(c, out, NOTE[f], t0 + (bar * 4 + 2) * BEAT); });
  for (let k = 0; k < 64; k += 1) if (k % 2 === 1) jingle(c, out, t0 + k * BEAT);
}

export function xmasMusicOn() { return timer !== null; }
export function onXmasMusic(fn: (on: boolean) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

function wanted() {
  try { return localStorage.getItem(PREF_KEY) !== "off" && localStorage.getItem(SOUND_KEY) !== "0"; } catch { return true; }
}
function setPref(on: boolean) { try { localStorage.setItem(PREF_KEY, on ? "on" : "off"); } catch {} }

/* the player's own switch */
export function toggleXmasMusic() {
  if (timer) { setPref(false); stopXmasMusic(); } else { setPref(true); startXmasMusic(); }
}

/* the menus are on screen: play if wanted, at once if sound is already
   allowed, otherwise on the first tap */
const onFirstTap = () => { removeTap(); if (armed && wanted() && !document.hidden) startXmasMusic(); };
function removeTap() { window.removeEventListener("pointerdown", onFirstTap); window.removeEventListener("keydown", onFirstTap); }
export function armXmasMusic() {
  if (typeof window === "undefined") return;
  armed = true;
  if (!wanted() || timer) return;
  if (ctx && ctx.state === "running") { startXmasMusic(); return; }
  removeTap();
  window.addEventListener("pointerdown", onFirstTap, { once: true, passive: true });
  window.addEventListener("keydown", onFirstTap, { once: true });
}
/* a game is on screen (or the season is over): quiet */
export function disarmXmasMusic() { armed = false; if (typeof window !== "undefined") removeTap(); stopXmasMusic(); }

export function startXmasMusic() {
  if (timer || typeof window === "undefined") return;
  const w = window as unknown as { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext || w.webkitAudioContext;
  if (!Ctor) return;
  if (!ctx) { ctx = new Ctor(); }
  if (ctx.state === "suspended") void ctx.resume();
  master = ctx.createGain(); master.gain.value = 0.11; master.connect(ctx.destination);
  loopAt = ctx.currentTime + 0.1;
  scheduleLoop(ctx, master, loopAt);
  /* line up the next loop shortly before this one ends */
  timer = setInterval(() => {
    if (!ctx || !master) return;
    if (ctx.currentTime > loopAt + LOOP_BEATS * BEAT - 2) { loopAt += LOOP_BEATS * BEAT; scheduleLoop(ctx, master, loopAt); }
  }, 500);
  listeners.forEach((f) => f(true));
}

export function stopXmasMusic() {
  if (timer) clearInterval(timer);
  timer = null;
  if (master && ctx) { const m = master; m.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => m.disconnect(), 400); }
  master = null;
  listeners.forEach((f) => f(false));
}

if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopXmasMusic();
  else if (armed) armXmasMusic();
});
