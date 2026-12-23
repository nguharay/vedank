"use client";

import { useRef, useState } from "react";
import { haptic } from "../util";

/* ---------- slow / normal / fast ----------
   Every action game opens on its own card with these three buttons: tapping
   one starts the game at that speed. The rate scales the clock of the game
   (how fast things fall, drift, march or lose patience), never the sums.
   Each speed keeps its own best score, so a slow record never hides a fast
   one; Normal keeps the key the game always had. */
export type Speed = 0 | 1 | 2;
export const SPEEDS: { icon: string; en: string; ja: string; rate: number }[] = [
  { icon: "🐢", en: "Slow", ja: "ゆっくり", rate: 0.65 },
  { icon: "🐇", en: "Normal", ja: "ふつう", rate: 1 },
  { icon: "⚡", en: "Fast", ja: "はやい", rate: 1.4 },
];
const speedKey = (id: string) => `sutraSprint.speed.${id}`;
export function readSpeed(id: string): Speed {
  try { const v = localStorage.getItem(speedKey(id)); return v === "0" ? 0 : v === "2" ? 2 : 1; } catch { return 1; }
}
export const bestKeyAt = (key: string, sp: Speed) => (sp === 1 ? key : `${key}.${sp === 0 ? "slow" : "fast"}`);

/* the speed picked for one game (remembered on this phone). `rate` is a ref,
   so a frame loop started before a re-render still reads the right one. */
export function useSpeed(id: string) {
  const [speed, setSpeed] = useState<Speed>(() => readSpeed(id));
  const rate = useRef(SPEEDS[speed].rate);
  const at = useRef<Speed>(speed);
  function choose(sp: Speed) {
    setSpeed(sp); at.current = sp; rate.current = SPEEDS[sp].rate;
    try { localStorage.setItem(speedKey(id), String(sp)); } catch {}
  }
  return { speed, rate, at, choose };
}

export function SpeedPick({ speed, ja, onPick }: { speed: Speed; ja: boolean; onPick: (sp: Speed) => void }) {
  return (
    <div className="speed-pick" role="group" aria-label={ja ? "はやさをえらんでスタート" : "Pick a speed to start"}>
      <span className="party-mode-ask">{ja ? "はやさをえらんでスタート" : "Pick a speed to start"}</span>
      <div className="party-mode-list">
        {SPEEDS.map((s, i) => (
          <button key={s.en} className={`party-mode-opt${speed === i ? " last" : ""}`} onClick={() => { haptic(6); onPick(i as Speed); }}>
            <i aria-hidden="true">{s.icon}</i><span>{ja ? s.ja : s.en}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
