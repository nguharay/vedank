"use client";

import { useEffect, useRef, useState } from "react";
import { nativeHaptic } from "@/lib/native";

export function ri(a: number, b: number) {
  return Math.floor(Math.random() * (b - a + 1)) + a;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function weightedPick<T extends string>(pairs: [T, number][]): T {
  const total = pairs.reduce((s, p) => s + p[1], 0);
  let r = Math.random() * total;
  for (const [v, w] of pairs) {
    if (r < w) return v;
    r -= w;
  }
  return pairs[0][0];
}

/* VAPID keys travel as base64url; PushManager wants the raw bytes. */
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function RollUp({ to, ms = 650, prefix = "" }: { to: number; ms?: number; prefix?: string }) {
  const [n, setN] = useState(0);
  const reduce = useRef(false);
  useEffect(() => {
    reduce.current =
      typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce.current || to <= 0) return setN(to);
    let raf = 0;
    const started = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - started) / ms);
      /* ease-out: fast at first, then settles — a counter that decelerates
         feels like it is arriving somewhere. */
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <span className="rollup">{prefix}{n.toLocaleString("en-IN")}</span>;
}

export function fmt(n: number) {
  return n.toLocaleString("en-IN");
}

export function sameLoc(a: Loc | null, b: Loc | null) {
  return !!a && !!b && a.loc === b.loc && a.gi === b.gi && a.slot === b.slot && a.idx === b.idx;
}

export function msUntilUTCMidnight() {
  const now = new Date();
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  return next - now.getTime();
}

export function haptic(pattern: number | number[]) {
  /* in the store app, the phone's own haptics (iPhones have no navigator.vibrate) */
  if (nativeHaptic(pattern)) return;
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {}
  }
}

/* 1st / 2nd / 3rd / 4th — spelled out because "#4" reads as a quantity. */
export function rankLabel(n: number): string {
  if (n <= 0) return "-";
  const s = ["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : Math.min(n % 10, 4) % 4] ?? "th";
  return `${n}${s}`;
}

export function fmtDue(iso: string, ja: boolean): string {
  const day = 864e5;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const days = Math.max(0, Math.round((new Date(iso).getTime() - start.getTime()) / day));
  if (days <= 0) return ja ? "きょう" : "today";
  if (days === 1) return ja ? "あした" : "tomorrow";
  return ja ? `${days}日後` : `in ${days} days`;
}

export const SPRINT_LEN = 3;   /* puzzles per Matchstick Sprint */

export const PATH_POS = ["c", "l", "r", "c", "l", "r", "c", "l", "r", "c", "l", "r", "c"];

export const STAGE_POS = ["c", "l", "r", "l", "c"];

export const BLITZ_DEFAULT_LEVEL = 2;

/* one bought Time Boost is worth this much extra clock, for one run */
export const BLITZ_BOOST_MS = 4000;

export type View = "home" | "topic" | "stagemap" | "practice" | "arena" | "blitz" | "tricks" | "daily" | "review" | "comp" | "match" | "games" | "memory" | "quick" | "ttt" | "pop" | "runner" | "race" | "sushi" | "castle" | "konbini" | "crossword" | "crossmath" | "rhythm" | "ninja" | "party" | "space" | "river" | "slide" | "train";

export type Mode = "type" | "choice" | "target" | "truefalse" | "arcade" | "catch" | "balloon" | "numberline" | "draw";

export type Loc = { loc: "board" | "tray"; gi: number | null; slot: string | null; idx: number | null };

/* ---------- screen transitions ----------
   Screens slide like a native app: forward slides in from the right, back
   slides in from the left, tabs slide sideways by position. Uses the View
   Transitions API where the browser has it; elsewhere the change simply
   happens. Respects "reduce motion". `update` must commit synchronously
   (callers wrap React state changes in flushSync). */
export type NavDir = "forward" | "back" | "left" | "right" | "none";
export function transition(update: () => void, dir: NavDir = "forward") {
  const d = typeof document !== "undefined" ? (document as Document & { startViewTransition?: (cb: () => void) => unknown }) : null;
  const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!d?.startViewTransition || reduce || dir === "none") { update(); return; }
  d.documentElement.dataset.nav = dir;
  /* The screen change must happen even if the animation doesn't: a transition
     can be skipped or aborted (another one starts, the app is switched away
     from, an "invalid state"), and some browsers then never run the update —
     which left the app thinking it was on a screen it never showed, so taps
     to go there did nothing. Run it ourselves if it hasn't run in 800 ms, and
     swallow the animation's own rejections (they are not errors for us). */
  let ran = false;
  const once = () => { if (ran) return; ran = true; update(); };
  try {
    const vt = d.startViewTransition(once) as { ready?: Promise<unknown>; finished?: Promise<unknown>; updateCallbackDone?: Promise<unknown> } | undefined;
    vt?.ready?.catch(() => {});
    vt?.finished?.catch(() => {});
    vt?.updateCallbackDone?.catch(() => { once(); });
    setTimeout(once, 800);
  } catch { once(); }
}

/* Big, readable sums on game tiles (older players too). Every tile on a
   board uses ONE size, set by the board's widest text, so the board reads
   evenly (Ray: "not same fonts"). The size comes from the tile's own width
   (the tile sets container-type) and the text's length in "units": a figure
   or sign is one, a space a third. A worded label ("Digit sum of 21") may
   wrap to two lines, so it counts as half its length (or its longest word).
   Put boardFitStyle(allTexts) on the board; give each text the class
   "fit-text" inside a tile with class "fit-tile". */
function fitUnits(text: string): number {
  const u = (t: string) => [...t].reduce((a, ch) => a + (/\s/.test(ch) ? 0.34 : 1), 0);
  const full = u(text);
  if (!/[A-Za-z\u3040-\u30ff\u4e00-\u9fff]{2,}/.test(text)) return full;          /* a sum: one line */
  const longestWord = Math.max(...text.split(/\s+/).map(u));
  return Math.max(longestWord, Math.ceil(full / 2));
}
export function boardFitStyle(texts: string[]): Record<string, string> {
  const units = Math.max(2.4, ...texts.map(fitUnits));
  return { ["--units" as string]: String(units) };
}
