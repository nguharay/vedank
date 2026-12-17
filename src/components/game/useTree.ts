"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveTreeAction } from "@/lib/actions/game-actions";
import { NEW_TREE, mergeTree, openTreeGift, readTree, revealTree, sameTree, settleTree, treeDay, treeDroops, waterTree, type TreeState } from "@/lib/game/tree";

const GUEST_KEY = "sutraSprint.tree";

/* My tree. A guest's lives on this device. A signed-in player's belongs to the
   account: it comes with the page, every change is saved a moment later, and
   a copy here (under the account's own key, so players sharing a device each
   have their own) covers being offline. Looks again whenever the app comes
   back to the front, so a phone left open overnight still gets its morning. */
export function useTree(account: string | null, fromServer: TreeState | null) {
  const key = account ? `${GUEST_KEY}.${account}` : GUEST_KEY;
  const [tree, setTree] = useState<TreeState | null>(null);
  const [droop, setDroop] = useState(false);
  const saver = useRef<ReturnType<typeof setTimeout> | null>(null);
  const first = useRef(fromServer);

  const put = useCallback((s: TreeState) => {
    try { localStorage.setItem(key, JSON.stringify(s)); } catch {}
    setTree(s);
    setDroop(treeDroops(s, treeDay()));
  }, [key]);
  const memory = useRef<TreeState>(NEW_TREE);
  const read = useCallback((): TreeState => {
    try { return readTree(localStorage.getItem(key)); } catch { return memory.current; }
  }, [key]);
  const save = useCallback(() => {
    if (!account) return;
    if (saver.current) clearTimeout(saver.current);
    saver.current = setTimeout(() => {
      saver.current = null;
      saveTreeAction(read()).then((s) => {
        const now = read(), all = mergeTree(now, s);
        if (!sameTree(all, now)) put(all);
      }).catch(() => {});   /* still on this device: merged in next time */
    }, 1200);
  }, [account, put, read]);

  const change = useCallback((fn: (s: TreeState, today: string) => TreeState): TreeState => {
    const today = treeDay();
    const before = read();
    const s = fn(settleTree(before, today), today);
    memory.current = s;
    put(s);
    if (!sameTree(before, s)) save();
    return s;
  }, [put, read, save]);

  useEffect(() => {
    const open = () => {
      if (!account) { change((s) => s); return; }
      const server = first.current;
      let mine = read();
      /* a guest who has just made an account brings the tree along, once */
      if (!server && sameTree(mine, NEW_TREE)) {
        try { mine = readTree(localStorage.getItem(GUEST_KEY)); localStorage.removeItem(GUEST_KEY); } catch {}
      }
      const all = settleTree(server ? mergeTree(server, mine) : mine, treeDay());
      memory.current = all;
      put(all);
      if (!sameTree(all, server ?? NEW_TREE)) save();
    };
    const look = () => { if (document.visibilityState === "visible") change((s) => s); };
    const t = setTimeout(open, 0);
    document.addEventListener("visibilitychange", look);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", look); };
  }, [account, change, put, read, save]);

  return {
    tree, droop,
    water: useCallback(() => change(waterTree), [change]),
    reveal: useCallback(() => change(revealTree), [change]),
    openGift: useCallback(() => change(openTreeGift), [change]),
  };
}
