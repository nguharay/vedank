"use client";

import { useEffect, useRef } from "react";

/* ---- polling an online room, gently ----
   Every poll is a server call, and server time is what the hosting plan
   counts, so a room checks in only as often as the moment needs:

   - `every()` is asked before each poll, so the pace follows the game
     (fast while playing, slower in a lobby or on the results);
   - nothing is sent while the screen is off or the app is in the
     background, and one poll goes out the moment it comes back;
   - a poll never starts while the last one is still on its way;
   - a quiet screen (`idle()` true, nobody tapping, nothing changing) slows
     to IDLE_MS after IDLE_AFTER_MS, and wakes on the next tap or change.

   `poll(alive)` returns something that changes when the room does (any
   value); a change counts as activity. It must check `alive()` before
   using a reply, so a reply that lands after the player has left can't
   put the room back on screen. */
const IDLE_AFTER_MS = 120_000;
const IDLE_MS = 8_000;

export function useRoomPoll(key: string | null | undefined, poll: (alive: () => boolean) => Promise<unknown>, every: () => number, idle: () => boolean) {
  const fns = useRef({ poll, every, idle });
  useEffect(() => { fns.current = { poll, every, idle }; });

  useEffect(() => {
    if (!key) return;
    let live = true, busy = false, timer: ReturnType<typeof setTimeout> | null = null;
    let lastActive = Date.now(), lastSeen: unknown = undefined, slow = false;

    const schedule = () => {
      if (!live) return;
      if (timer) clearTimeout(timer);
      slow = fns.current.idle() && Date.now() - lastActive > IDLE_AFTER_MS;
      timer = setTimeout(run, slow ? IDLE_MS : Math.max(250, fns.current.every()));
    };
    const run = async () => {
      if (!live) return;
      if (document.hidden) { timer = null; return; }   /* resumes on visibilitychange */
      if (busy) { schedule(); return; }
      busy = true;
      try {
        const seen = await fns.current.poll(() => live);
        if (seen !== undefined && seen !== lastSeen) { if (lastSeen !== undefined) lastActive = Date.now(); lastSeen = seen; }
      } catch {}
      busy = false;
      schedule();
    };
    /* a tap on a quiet screen drops the long wait at once */
    const wake = () => { lastActive = Date.now(); if (slow && timer && !busy) schedule(); };
    const onVis = () => { if (!document.hidden && live) { wake(); if (timer) clearTimeout(timer); timer = null; void run(); } };

    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    schedule();
    return () => {
      live = false;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [key]);
}
