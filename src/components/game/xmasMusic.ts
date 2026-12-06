"use client";

/* 🎵 Christmas music for the season, two songs that take turns each time
   the music starts: the whole of "Jingle Bells" (traditional, 1857) on soft
   bells and a little bass, and "We Wish You a Merry Christmas" (traditional)
   as an Indian instrumental on sitar, tanpura and tabla. The browser plays them
   itself, so there is no audio file to download. On by default on the menus: browsers allow no
   sound before the first tap, so it starts on that tap. Turning it off lasts
   for this visit; the app's own sound switch is always respected. It keeps
   playing in the games (a little softer, under their sounds), but not in
   Rhythm Tap, which has its own music, and it stops when the app goes to
   the background. */

const NOTE: Record<string, number> = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
  G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
};
type Line = [string, number][];   /* [note, beats] */

/* the verse: "Dashing through the snow..." (16 bars) */
const V1: Line = [["G4", 1], ["E5", 1], ["D5", 1], ["C5", 1]];
const VERSE: Line = [
  ...V1, ["G4", 3], ["G4", 0.5], ["G4", 0.5],
  ...V1, ["A4", 4],
  ["A4", 1], ["F5", 1], ["E5", 1], ["D5", 1], ["B4", 4],
  ["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1], ["E5", 4],
  ...V1, ["G4", 4],
  ...V1, ["A4", 3], ["A4", 1],
  ["A4", 1], ["F5", 1], ["E5", 1], ["D5", 1], ["G5", 1], ["G5", 1], ["G5", 1], ["G5", 1],
  ["A5", 1], ["G5", 1], ["F5", 1], ["D5", 1], ["C5", 2], ["G5", 2],
];
/* the chorus: "Jingle bells, jingle bells..." (16 bars) */
const C1: Line = [["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["E5", 1], ["E5", 2], ["E5", 1], ["G5", 1], ["C5", 1.5], ["D5", 0.5], ["E5", 4]];
const CHORUS: Line = [
  ...C1,
  ["F5", 1], ["F5", 1], ["F5", 1.5], ["F5", 0.5], ["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5],
  ["E5", 1], ["D5", 1], ["D5", 1], ["E5", 1], ["D5", 2], ["G5", 2],
  ...C1,
  ["F5", 1], ["F5", 1], ["F5", 1], ["F5", 1], ["F5", 1], ["E5", 1], ["E5", 1], ["E5", 0.5], ["E5", 0.5],
  ["G5", 1], ["G5", 1], ["F5", 1], ["D5", 1], ["C5", 4],
];
/* chord roots per bar, bass on beats 1 and 3 */
const C_ = ["C3", "G3"], F_ = ["F3", "C3"], G_ = ["G3", "D3"];
const VERSE_BASS = [C_, C_, C_, F_, F_, G_, G_, C_, C_, C_, C_, F_, F_, G_, G_, C_];
const CHORUS_BASS = [C_, C_, C_, C_, F_, C_, G_, ["G3", "B3"], C_, C_, C_, C_, F_, C_, G_, C_];
/* the whole song: verse, chorus, verse, chorus, then a bar's rest */
const SONG: Line = [...VERSE, ...CHORUS, ...VERSE, ...CHORUS];
const SONG_BASS = [...VERSE_BASS, ...CHORUS_BASS, ...VERSE_BASS, ...CHORUS_BASS];
const BEAT = 0.3;                       /* seconds */
const SONG_BEATS = SONG.reduce((n, [, l]) => n + l, 0);
const LOOP_BEATS = SONG_BEATS + 4;

/* every sound in the song, in time order; played a little ahead as it goes,
   so only a second or so of notes exists at once */
type Ev = { beat: number; kind: "bell" | "bass" | "jingle" | "sitar" | "tanpura" | "tabla"; f: number; len: number };
const JINGLE_EVENTS: Ev[] = (() => {
  const ev: Ev[] = [];
  let b = 0;
  for (const [n, len] of SONG) { ev.push({ beat: b, kind: "bell", f: NOTE[n], len }); b += len; }
  SONG_BASS.forEach(([r, f], bar) => {
    ev.push({ beat: bar * 4, kind: "bass", f: NOTE[r], len: 2 }, { beat: bar * 4 + 2, kind: "bass", f: NOTE[f], len: 2 });
  });
  /* sleigh bells on the off-beats, only in the choruses */
  const vb = VERSE.reduce((n, [, l]) => n + l, 0), cb = CHORUS.reduce((n, [, l]) => n + l, 0);
  for (const start of [vb, vb + cb + vb]) for (let k = 1; k < cb; k += 2) ev.push({ beat: start + k, kind: "jingle", f: 0, len: 0 });
  return ev.sort((x, y) => x.beat - y.beat);
})();

/* the second song: "We Wish You a Merry Christmas" (a traditional carol) as
   an Indian instrumental: the tune on a sitar, a tanpura drone, and tabla in
   dadra taal, a six-beat cycle that fits the carol's three-beat bars.
   WISH is the tune after its first "We" (16 bars of 3 beats). */
const WISH: Line = [
  ["C5", 1], ["C5", 0.5], ["D5", 0.5], ["C5", 0.5], ["B4", 0.5], ["A4", 1], ["A4", 1], ["A4", 1],
  ["D5", 1], ["D5", 0.5], ["E5", 0.5], ["D5", 0.5], ["C5", 0.5], ["B4", 1], ["G4", 1], ["G4", 1],
  ["E5", 1], ["E5", 0.5], ["F5", 0.5], ["E5", 0.5], ["D5", 0.5], ["C5", 1], ["A4", 1], ["G4", 0.5], ["G4", 0.5],
  ["A4", 1], ["D5", 1], ["B4", 1], ["C5", 2], ["G4", 1],
  ["C5", 1], ["C5", 1], ["C5", 1], ["B4", 2], ["B4", 1],
  ["C5", 1], ["B4", 1], ["A4", 1], ["G4", 2], ["D5", 1],
  ["E5", 1], ["D5", 1], ["C5", 1], ["G5", 1], ["G4", 1], ["G4", 0.5], ["G4", 0.5],
  ["A4", 1], ["D5", 1], ["B4", 1], ["C5", 2],
];
const WISH_BEATS = 1 + WISH.reduce((n, [, l]) => n + l, 0);   /* "We" and the tune: 48, the last bar's third beat being the next "We" */
/* dadra: dha dhi na | dha tu na (0 dha, 1 dhi, 2 na, 3 tu) */
const DADRA = [0, 1, 2, 0, 3, 2];
const INDIAN_EVENTS: Ev[] = (() => {
  const ev: Ev[] = [];
  /* a cycle of drone and tabla first; "We" falls on the last beat of it,
     so each bar of the tune starts with the tabla cycle */
  const intro = 6;
  let b = intro - 1;
  for (let k = 0; k < 2; k++) {
    ev.push({ beat: b, kind: "sitar", f: NOTE.G4, len: 1 }); b += 1;
    for (const [n, len] of WISH) { ev.push({ beat: b, kind: "sitar", f: NOTE[n], len }); b += len; }
  }
  const total = intro - 1 + WISH_BEATS * 2 + 1;
  for (let k = 0; k < total; k += 6) {
    /* tanpura: Pa, Sa, Sa, low Sa */
    ev.push({ beat: k, kind: "tanpura", f: NOTE.G3, len: 3 }, { beat: k + 1.5, kind: "tanpura", f: NOTE.C4, len: 3 },
      { beat: k + 3, kind: "tanpura", f: NOTE.C4, len: 3 }, { beat: k + 4.5, kind: "tanpura", f: NOTE.C3, len: 3 });
  }
  for (let k = 0; k < total; k++) ev.push({ beat: k, kind: "tabla", f: DADRA[k % 6], len: 0 });
  return ev.sort((x, y) => x.beat - y.beat);
})();
/* 102 beats, 17 whole tabla cycles, so the loop never breaks the rhythm */
const INDIAN_BEATS = 6 - 1 + WISH_BEATS * 2 + 1;

/* the two songs take turns: each time the music starts, the other one */
type Track = { events: Ev[]; loopBeats: number; beat: number };
/* the Indian track is set aside for now (to come back later): set this to
   true and the two songs take turns again */
const INDIAN_ON = false;
const TRACKS: Track[] = [
  { events: JINGLE_EVENTS, loopBeats: LOOP_BEATS, beat: BEAT },
  ...(INDIAN_ON ? [{ events: INDIAN_EVENTS, loopBeats: INDIAN_BEATS, beat: 0.36 }] : []),
];
let track = 0, nextTrack = 0;

/* "off" once the player stops it: for this visit only (sessionStorage), so
   every new visit starts with the music on again */
const PREF_KEY = "sutraSprint.xmasMusic";
const SOUND_KEY = "sutraSprint.soundOn";        /* the app's sound switch (useSound) */
let ctx: AudioContext | null = null, master: GainNode | null = null;
let armed = false;                              /* this screen wants music */
let level = 0.22;                               /* softer in a game */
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

/* a plucked sitar: bright, a little buzz, sliding into the note (meend) */
function sitar(c: AudioContext, out: AudioNode, f: number, t: number, len: number) {
  const end = t + Math.max(0.9, len * 1.3);
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 4;
  lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(900, t + Math.min(0.8, len));
  const v = c.createGain();
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.32, t + 0.005); v.gain.exponentialRampToValueAtTime(0.0001, end);
  for (const [type, mul, g] of [["sawtooth", 1, 1], ["square", 2.003, 0.18]] as const) {
    const o = c.createOscillator(), og = c.createGain();
    o.type = type; og.gain.value = g;
    o.frequency.setValueAtTime(f * mul * 0.97, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.07);
    o.connect(og); og.connect(lp); o.start(t); o.stop(end + 0.05);
  }
  lp.connect(v); v.connect(out);
}
/* a tanpura string: soft and long */
function tanpura(c: AudioContext, out: AudioNode, f: number, t: number, len: number) {
  for (const [mul, g, type] of [[1, 0.16, "triangle"], [2, 0.05, "sine"], [3, 0.03, "sine"]] as const) {
    const o = c.createOscillator(), v = c.createGain();
    o.type = type; o.frequency.value = f * mul;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.04); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v); v.connect(out); o.start(t); o.stop(t + len + 0.05);
  }
}
/* tabla: the low bayan drum swoops down, the high dayan rings */
function drum(c: AudioContext, out: AudioNode, t: number, f0: number, f1: number, g: number, dur: number, type: OscillatorType = "sine") {
  const o = c.createOscillator(), v = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function tabla(c: AudioContext, out: AudioNode, stroke: number, t: number) {
  if (stroke === 0 || stroke === 1) drum(c, out, t, 120, 70, 0.45, 0.38);            /* bayan */
  if (stroke === 0 || stroke === 2) { drum(c, out, t, 540, 523, 0.22, 0.2); drum(c, out, t, 1600, 1500, 0.05, 0.03, "triangle"); }  /* na */
  if (stroke === 1) drum(c, out, t, 420, 400, 0.14, 0.12);                            /* dhi */
  if (stroke === 3) drum(c, out, t, 400, 392, 0.2, 0.32);                             /* tu: open ring */
}

let next = 0;                                   /* the next event to play */
function play(c: AudioContext, out: AudioNode, e: Ev, t: number, beat: number) {
  if (e.kind === "bell") bell(c, out, e.f, t, e.len * beat);
  else if (e.kind === "bass") bass(c, out, e.f, t);
  else if (e.kind === "jingle") jingle(c, out, t);
  else if (e.kind === "sitar") sitar(c, out, e.f, t, e.len * beat);
  else if (e.kind === "tanpura") tanpura(c, out, e.f, t, e.len * beat);
  else tabla(c, out, e.f, t);
}
function pump() {
  if (!ctx || !master) return;
  const until = ctx.currentTime + 1.2;
  const tr = TRACKS[track];
  for (;;) {
    if (next >= tr.events.length) { next = 0; loopAt += tr.loopBeats * tr.beat; }
    const e = tr.events[next], t = loopAt + e.beat * tr.beat;
    if (t > until) break;
    if (t >= ctx.currentTime - 0.05) play(ctx, master, e, Math.max(t, ctx.currentTime), tr.beat);
    next++;
  }
}

export function xmasMusicOn() { return timer !== null; }
export function onXmasMusic(fn: (on: boolean) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

function wanted() {
  try { return sessionStorage.getItem(PREF_KEY) !== "off" && localStorage.getItem(SOUND_KEY) !== "0"; } catch { return true; }
}
function setPref(on: boolean) { try { sessionStorage.setItem(PREF_KEY, on ? "on" : "off"); } catch {} }
/* (an "off" kept from before, when it lasted for good, is dropped) */
try { if (typeof localStorage !== "undefined") localStorage.removeItem(PREF_KEY); } catch {}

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
/* softer under a game's own sounds, fuller on the menus */
export function setXmasQuiet(quiet: boolean) {
  level = quiet ? 0.15 : 0.22;
  if (master && ctx) master.gain.setTargetAtTime(level, ctx.currentTime, 0.3);
}
/* Rhythm Tap, the sound switched off, or the season over: quiet */
export function disarmXmasMusic() { armed = false; if (typeof window !== "undefined") removeTap(); stopXmasMusic(); }

export function startXmasMusic() {
  if (timer || typeof window === "undefined") return;
  const w = window as unknown as { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext || w.webkitAudioContext;
  if (!Ctor) return;
  if (!ctx) { ctx = new Ctor(); }
  if (ctx.state === "suspended") void ctx.resume();
  master = ctx.createGain(); master.gain.value = level; master.connect(ctx.destination);
  track = nextTrack; nextTrack = (track + 1) % TRACKS.length;
  loopAt = ctx.currentTime + 0.1; next = 0;
  pump();
  timer = setInterval(pump, 250);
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
