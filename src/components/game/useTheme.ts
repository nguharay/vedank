"use client";
import { useEffect, useRef, useState } from "react";

/* A new key on 19 Dec 2026: everyone starts on Auto once, whatever they had
   picked before; a choice made from now on is kept. */
const STORE_KEY = "sutraSprint.theme2";
const OLD_KEY = "sutraSprint.theme";
/* "system" is the Auto choice. It follows the clock on the phone: bright in
   the day, dark from the evening (18:00) until morning (6:00). */
export type ThemeChoice = "system" | "light" | "dark";

export const NIGHT_FROM = 18;
export const NIGHT_TO = 6;
const isNight = () => { const h = new Date().getHours(); return h >= NIGHT_FROM || h < NIGHT_TO; };

function paint(choice: ThemeChoice) {
  const want = choice === "system" ? (isNight() ? "dark" : "light") : choice;
  const root = document.documentElement;
  if (root.getAttribute("data-theme") !== want) root.setAttribute("data-theme", want);
}

export function useTheme() {
  const [theme, setThemeState] = useState<ThemeChoice>("system");
  const choice = useRef<ThemeChoice>("system");

  useEffect(() => {
    let saved: ThemeChoice = "system";
    try {
      localStorage.removeItem(OLD_KEY);
      const s = localStorage.getItem(STORE_KEY);
      if (s === "light" || s === "dark") saved = s;
    } catch {}
    choice.current = saved;
    paint(saved);
    const t0 = setTimeout(() => setThemeState(saved), 0);
    /* Auto turns over by itself at 18:00 and 6:00, also when the app comes
       back to the front after a while away */
    const tick = () => paint(choice.current);
    const iv = setInterval(tick, 60_000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearTimeout(t0); clearInterval(iv); document.removeEventListener("visibilitychange", tick); };
  }, []);

  function apply(next: ThemeChoice) {
    choice.current = next;
    setThemeState(next);
    try {
      localStorage.setItem(STORE_KEY, next);
    } catch {}
    paint(next);
  }

  function cycle() {
    apply(theme === "system" ? "light" : theme === "light" ? "dark" : "system");
  }

  return { theme, setTheme: apply, cycle };
}
