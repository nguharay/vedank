"use client";

import { isJingleDay, isMusicSeason } from "@/lib/season";

/* 🎵 Christmas music for the season: the whole of "Jingle Bells"
   (traditional, 1857) on soft bells and a little bass, taking turns with
   three gentle versions of "We Wish You a Merry Christmas" (traditional): on
   a bamboo flute, as a music-box lullaby, and on a santoor with quiet tabla.
   When one ends the next begins. The browser plays them itself, so there is
   no audio file to download. On by default on the menus: browsers allow no
   sound before the first tap, so it starts on that tap. Turned off, it stays
   off until it is turned on again; the app's own sound switch is always respected. It keeps
   playing in the games (a little softer, under their sounds), but not in
   Rhythm Tap, which has its own music, and it stops when the app goes to
   the background. Jingle Bells ends after 25 December; the three
   gentle versions take turns until 3 January (Japan time). */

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
type Ev = { beat: number; kind: "bell" | "bass" | "jingle" | "tune" | "under" | "drone" | "tabla"; f: number; len: number };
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

/* the second song: "We Wish You a Merry Christmas" (a traditional carol) over
   a slow drone, with a six-beat tabla cycle (dadra) in the santoor version.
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
/* two soft notes under each bar of the tune */
const UNDER: [string, string][] = [
  ["C4", "E4"], ["A3", "C4"], ["A3", "D4"], ["B3", "D4"], ["B3", "E4"], ["A3", "C4"], ["A3", "D4"], ["C4", "E4"],
  ["C4", "E4"], ["B3", "D4"], ["A3", "C4"], ["B3", "D4"], ["C4", "E4"], ["B3", "D4"], ["A3", "D4"], ["C4", "E4"],
];
/* a little answer of its own between the two halves (8 bars) */
const BETWEEN: Line = [
  ["G4", 1], ["C5", 1], ["E5", 1], ["E5", 1], ["C5", 1], ["A4", 1], ["A4", 1], ["C5", 1], ["F5", 1], ["D5", 1], ["B4", 1], ["G4", 1],
  ["E5", 1], ["D5", 1], ["C5", 1], ["C5", 1], ["B4", 1], ["A4", 1], ["A4", 1], ["B4", 1], ["D5", 1], ["B4", 2],
];
/* a cycle of drone; the tune, then again with notes under it; the answer;
   the tune an octave down, then once more with notes under it. The first
   "We" falls on the last beat of a cycle, so each bar starts with it. */
const WISH_START = 5, SECOND = WISH_START + WISH_BEATS * 2 + 24;
const WISH_TOTAL = SECOND + WISH_BEATS * 2 + 1;       /* 222 beats: 37 whole cycles */
const WISH_EVENTS: Ev[] = (() => {
  const ev: Ev[] = [];
  const line = (at: number, notes: Line, mul = 1) => {
    let b = at;
    for (const [n, len] of notes) { ev.push({ beat: b, kind: "tune", f: NOTE[n] * mul, len }); b += len; }
  };
  const under = (at: number) => UNDER.forEach(([x, y], bar) => {
    ev.push({ beat: at + 1 + bar * 3, kind: "under", f: NOTE[x], len: 2 }, { beat: at + 2 + bar * 3, kind: "under", f: NOTE[y], len: 2 });
  });
  const tune: Line = [["G4", 1], ...WISH];
  line(WISH_START, tune);
  line(WISH_START + WISH_BEATS, tune); under(WISH_START + WISH_BEATS);
  line(WISH_START + WISH_BEATS * 2 + 1, BETWEEN);
  line(SECOND, tune, 0.5);
  line(SECOND + WISH_BEATS, tune); under(SECOND + WISH_BEATS);
  for (let k = 0; k < WISH_TOTAL; k += 6) {
    /* Pa, Sa, Sa, low Sa */
    ev.push({ beat: k, kind: "drone", f: NOTE.G3, len: 3 }, { beat: k + 1.5, kind: "drone", f: NOTE.C4, len: 3 },
      { beat: k + 3, kind: "drone", f: NOTE.C4, len: 3 }, { beat: k + 4.5, kind: "drone", f: NOTE.C3, len: 3 });
  }
  for (let k = 0; k < WISH_TOTAL; k++) ev.push({ beat: k, kind: "tabla", f: DADRA[k % 6], len: 0 });
  return ev.sort((x, y) => x.beat - y.beat);
})();

/* the songs in turn, Jingle Bells between the gentle ones. `echo` is how
   much of the room is heard. */
type Voice = "bells" | "flute" | "box" | "santoor";
type Track = { voice: Voice; events: Ev[]; loopBeats: number; beat: number; echo: number };
const JINGLE: Track = { voice: "bells", events: JINGLE_EVENTS, loopBeats: LOOP_BEATS, beat: BEAT, echo: 0 };
const wish = (voice: Voice, beat: number, echo: number): Track => ({ voice, events: WISH_EVENTS, loopBeats: WISH_TOTAL + 4, beat, echo });
const FLUTE = wish("flute", 0.48, 0.3), BOX = wish("box", 0.5, 0.3), SANTOOR = wish("santoor", 0.42, 0.22);
const WITH_JINGLE: Track[] = [JINGLE, FLUTE, JINGLE, BOX, JINGLE, SANTOOR];
const GENTLE: Track[] = [FLUTE, BOX, SANTOOR];
let track: Track = FLUTE, turn = 0;
function nextSong(): Track {
  const list = isJingleDay(Date.now()) ? WITH_JINGLE : GENTLE;
  return list[turn++ % list.length];
}

/* on by default; once the player turns it off it stays off, on every later
   visit too, until they turn it on again (localStorage) */
const PREF_KEY = "sutraSprint.xmasMusic";
const SOUND_KEY = "sutraSprint.soundOn";        /* the app's sound switch (useSound) */
let ctx: AudioContext | null = null, master: GainNode | null = null, echo: GainNode | null = null;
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

/* one plain tone that swells in and dies away */
function tone(c: AudioContext, out: AudioNode, type: OscillatorType, f: number, t: number, rise: number, g: number, dur: number) {
  const o = c.createOscillator(), v = c.createGain();
  o.type = type; o.frequency.value = f;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + rise); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
/* a bamboo flute: breathy sines, sliding in, with a slow waver */
function flute(c: AudioContext, out: AudioNode, f: number, t: number, len: number, loud: number) {
  const d = Math.max(0.35, len * 1.05), v = c.createGain(), end = t + d + 0.12;
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.16 * loud, t + 0.07);
  v.gain.setValueAtTime(0.15 * loud, t + d * 0.7); v.gain.linearRampToValueAtTime(0, end); v.connect(out);
  const wave = c.createOscillator(), depth = c.createGain();
  wave.frequency.value = 4.8; depth.gain.setValueAtTime(0, t); depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.35);
  wave.connect(depth); wave.start(t); wave.stop(end);
  for (const [mul, g] of [[1, 1], [2, 0.16], [3, 0.05]]) {
    const o = c.createOscillator(), q = c.createGain();
    q.gain.value = g; o.frequency.setValueAtTime(f * mul * 0.985, t); o.frequency.exponentialRampToValueAtTime(f * mul, t + 0.08);
    depth.connect(o.frequency); o.connect(q); q.connect(v); o.start(t); o.stop(end);
  }
}
/* a music box */
function box(c: AudioContext, out: AudioNode, f: number, t: number, loud: number) {
  for (const [mul, g, d] of [[2, 0.2, 1.6], [4, 0.05, 0.8], [1, 0.12, 1.8], [8.1, 0.012, 0.2]]) tone(c, out, "sine", f * mul, t, 0.006, g * loud, d);
}
/* a santoor: struck strings, two to a note */
function santoor(c: AudioContext, out: AudioNode, f: number, t: number, loud: number) {
  for (const [mul, g, d] of [[1, 0.24, 1.5], [1.003, 0.12, 1.3], [2, 0.07, 0.8], [3, 0.04, 0.4]]) tone(c, out, "triangle", f * mul, t, 0.004, g * loud, d);
}
/* the hum under the lullaby */
function hum(c: AudioContext, out: AudioNode, f: number, t: number, len: number) {
  for (const [mul, g] of [[1, 0.07], [1.004, 0.05], [2, 0.02]]) tone(c, out, "sine", f * mul, t, 0.5, g, len * 1.5);
}
/* a soft room around the gentle versions, made once */
let room: AudioBuffer | null = null;
function makeEcho(c: BaseAudioContext, from: AudioNode): GainNode {
  if (!room) {
    room = c.createBuffer(1, Math.floor(c.sampleRate * 1.8), c.sampleRate);
    const d = room.getChannelData(0);
    for (let i = 0, y = 0; i < d.length; i++) { y += 0.25 * (Math.random() * 2 - 1 - y); d[i] = y * Math.pow(1 - i / d.length, 3); }
  }
  const cv = c.createConvolver(), wet = c.createGain();
  cv.buffer = room; wet.gain.value = 0; from.connect(cv); cv.connect(wet); wet.connect(c.destination);
  return wet;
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
function drum(c: AudioContext, out: AudioNode, t: number, f0: number, f1: number, g: number, dur: number) {
  const o = c.createOscillator(), v = c.createGain();
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.004); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function tabla(c: AudioContext, out: AudioNode, stroke: number, t: number) {
  /* played with the fingertips: a quiet pulse under the tune */
  if (stroke === 0 || stroke === 1) drum(c, out, t, 105, 68, 0.2, 0.42);              /* bayan */
  if (stroke === 0 || stroke === 2) drum(c, out, t, 530, 523, 0.06, 0.22);            /* na */
  if (stroke === 1) drum(c, out, t, 400, 392, 0.05, 0.16);                            /* dhi */
  if (stroke === 3) drum(c, out, t, 397, 392, 0.06, 0.34);                            /* tu: open ring */
}

let next = 0;                                   /* the next event to play */
function play(c: AudioContext, out: AudioNode, e: Ev, t: number, tr: Track) {
  const len = e.len * tr.beat, loud = e.kind === "under" ? 0.4 : 1;
  if (e.kind === "bell") bell(c, out, e.f, t, len);
  else if (e.kind === "bass") bass(c, out, e.f, t);
  else if (e.kind === "jingle") jingle(c, out, t);
  else if (e.kind === "tabla") { if (tr.voice === "santoor") tabla(c, out, e.f, t); }
  else if (e.kind === "drone") { if (tr.voice === "box") hum(c, out, e.f, t, len); else tanpura(c, out, e.f, t, len); }
  else if (tr.voice === "flute") flute(c, out, e.f, t, len, loud);
  else if (tr.voice === "box") box(c, out, e.f, t, loud);
  else santoor(c, out, e.f, t, loud);
}
function pump() {
  if (!ctx || !master) return;
  /* still open when the season ends: fade out */
  if (!isMusicSeason(Date.now())) { stopXmasMusic(); return; }
  /* still open when Christmas Day ends: on to a gentle tune */
  if (track === JINGLE && !isJingleDay(Date.now())) { stopXmasMusic(); startXmasMusic(); return; }
  const until = ctx.currentTime + 1.2;
  for (;;) {
    let tr = track;
    if (next >= tr.events.length) {
      /* this song is over: on to the next one */
      next = 0; loopAt += tr.loopBeats * tr.beat;
      tr = track = nextSong();
      echo?.gain.setValueAtTime(tr.echo, Math.max(loopAt, ctx.currentTime));
    }
    const e = tr.events[next], t = loopAt + e.beat * tr.beat;
    if (t > until) break;
    if (t >= ctx.currentTime - 0.05) play(ctx, master, e, Math.max(t, ctx.currentTime), tr);
    next++;
  }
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
  if (!isMusicSeason(Date.now()) || !wanted() || timer) return;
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
  if (!isMusicSeason(Date.now())) return;
  if (timer || typeof window === "undefined") return;
  const w = window as unknown as { webkitAudioContext?: typeof AudioContext };
  const Ctor = window.AudioContext || w.webkitAudioContext;
  if (!Ctor) return;
  if (!ctx) { ctx = new Ctor(); }
  if (ctx.state === "suspended") void ctx.resume();
  master = ctx.createGain(); master.gain.value = level; master.connect(ctx.destination);
  echo = makeEcho(ctx, master);
  track = nextSong();
  echo.gain.value = track.echo;
  loopAt = ctx.currentTime + 0.1; next = 0;
  pump();
  timer = setInterval(pump, 250);
  listeners.forEach((f) => f(true));
}

export function stopXmasMusic() {
  if (timer) clearInterval(timer);
  timer = null;
  if (master && ctx) { const m = master, w = echo; m.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => m.disconnect(), 400); setTimeout(() => w?.disconnect(), 2500); }
  master = null; echo = null;
  listeners.forEach((f) => f(false));
}

if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopXmasMusic();
  else if (armed) armXmasMusic();
});
