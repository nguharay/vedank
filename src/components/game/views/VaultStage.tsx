"use client";

import { useEffect, useRef, useState } from "react";
import { haptic } from "../util";
import { VAULT_ROUNDS, VAULT_MAX_GUESSES, VAULT_PENALTY_MS } from "@/lib/game/vault";
import type { PartyView } from "@/lib/game/party";

/* ---- 🔐 Vault Crackers: the board ----
   The vault door with one dial per digit (what I am typing), my clue cards
   (with Share, so a team playing apart can still pool them), the clues the
   team has shared, who holds how many, and the team's wrong guesses so no
   one tries them twice. A keypad sends a guess once every dial is set. In
   the reveal: the secret, and every clue so the team can see how it fits. */

type Props = {
  room: PartyView; ja: boolean; now: number;
  onMove: (kind: "g" | "s", round: number, value: number) => void;
};

export function VaultStage(props: Props) {
  /* a fresh board each vault */
  return <Board key={`${props.room.round}:${props.room.vault!.r}`} {...props} />;
}

function Board({ room, ja, now, onMove }: Props) {
  const v = room.vault!;
  /* the code being typed, one box per digit; any box can be tapped and
     filled, in any order */
  const [entry, setEntry] = useState<string[]>(() => Array(room.vault!.digits).fill(""));
  const [at, setAt] = useState(0);
  const [shake, setShake] = useState(0);
  const myKey = room.players.find((p) => p.me)?.key;
  const myWrong = v.wrong.filter((w) => w.key === myKey).length;
  const seen = useRef(myWrong);
  const playing = v.phase === "play" && room.status === "playing";
  const secs = (at: number) => Math.max(0, Math.ceil((at - now) / 1000));
  const nameOf = (key: string | null) => {
    const p = room.players.find((x) => x.key === key);
    return p ? (p.me ? (ja ? "きみ" : "You") : p.name) : "?";
  };
  const left = VAULT_MAX_GUESSES - v.myGuesses;

  /* my guess came back wrong: shake the door */
  useEffect(() => {
    if (myWrong > seen.current) { setShake(Date.now()); haptic(40); }
    seen.current = myWrong;
  }, [myWrong]);

  const full = entry.every((d) => d !== "");
  const clear = () => { setEntry(Array(v.digits).fill("")); setAt(0); };
  function press(d: string) {
    if (!playing) return;
    if (d === "⌫") {
      /* empty the box I am on, or step back to the one before */
      const i = entry[at] ? at : Math.max(0, at - 1);
      setEntry((e) => e.map((x, k) => (k === i ? "" : x))); setAt(i); haptic(5); return;
    }
    if (at === 0 && d === "0") return;                    /* no leading zero */
    const next = entry.map((x, k) => (k === at ? d : x));
    setEntry(next); haptic(6);
    /* on to the next empty box after this one (or the first empty one) */
    const after = next.findIndex((x, k) => k > at && !x);
    const any = next.findIndex((x) => !x);
    setAt(after >= 0 ? after : any >= 0 ? any : at);
  }
  function open() {
    if (!playing || !full || left <= 0) return;
    const n = Number(entry.join(""));
    if (v.wrong.some((w) => w.v === n)) { clear(); setShake(Date.now()); return; }
    onMove("g", v.r, n);
    clear();
    haptic(12);
  }

  const dials = Array.from({ length: v.digits }, (_, i) => (v.answer !== null ? String(v.answer)[i] : entry[i] ?? ""));

  return (
    <div className="vt">
      <div className="vt-top">
        <span className="vt-round mono">{ja ? `金庫 ${v.r + 1}/${VAULT_ROUNDS}` : `Vault ${v.r + 1}/${VAULT_ROUNDS}`}</span>
        <span className="vt-score mono">⭐ {v.total}</span>
        <span className={`vt-clock mono${playing && secs(v.endsAt) <= 15 ? " hot" : ""}`}>⏱ {v.phase === "play" ? secs(v.endsAt) : secs(v.nextAt)}s</span>
      </div>

      <div key={shake} className={`vt-door${shake ? " shake" : ""}${v.crackedBy ? " open" : ""}${v.answer !== null && !v.crackedBy ? " fail" : ""}`}>
        <span className="vt-lock" aria-hidden="true">{v.answer === null ? "🔒" : v.crackedBy ? "🔓" : "⏰"}</span>
        <div className="vt-dials" aria-label={ja ? `${v.digits}けたの数` : `${v.digits}-digit number`}>
          {dials.map((d, i) => (
            <button key={i} className={`vt-dial mono${d ? " set" : ""}${playing && i === at ? " at" : ""}`} disabled={!playing}
              onClick={() => { setAt(i); haptic(4); }} aria-label={ja ? `${i + 1}けため${d ? `：${d}` : ""}` : `Digit ${i + 1}${d ? `: ${d}` : ""}`}>{d || "?"}</button>
          ))}
        </div>
      </div>

      {v.phase === "play" ? (
        <>
          <div className="vt-clues">
            <div className="vt-head">{ja ? `🕵️ ヒント（${v.clueCount}こ）` : `🕵️ Clues (${v.clueCount})`}<small>{ja ? " ぜんぶ合う数がこたえ" : " the number fits them all"}</small></div>
            {v.myClues.map((c) => (
              <div key={c.i} className="vt-clue mine"><span>{ja ? c.ja : c.en}</span></div>
            ))}
          </div>

          {v.wrong.length > 0 && (
            <div className="vt-wrong">{ja ? "ちがった数：" : "Not it: "}
              {v.wrong.map((w, i) => <span key={i} className="mono" title={nameOf(w.key)}>{w.v}</span>)}
            </div>
          )}

          <div className="vt-pad">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫"].map((d) => (
              <button key={d} className={`vt-key mono${d === "⌫" ? " back" : ""}`} onClick={() => press(d)} disabled={!playing}
                aria-label={d === "⌫" ? (ja ? "けす" : "Delete") : d}>{d}</button>
            ))}
            <button className="vt-key go" onClick={open} disabled={!playing || !full || left <= 0}>{ja ? "あける" : "Open"}</button>
          </div>
          <div className="vt-note">{left <= 0
            ? (ja ? "この金庫はもう答えられないよ。チームにまかせよう" : "No guesses left for you on this vault. Help your team!")
            : (ja ? `まちがえると −${VAULT_PENALTY_MS / 1000}秒。のこり ${left}回` : `A wrong guess costs ${VAULT_PENALTY_MS / 1000}s. ${left} guesses left`)}</div>
        </>
      ) : (
        <div className="vt-reveal">
          <div className="vt-reveal-head">{v.crackedBy
            ? (ja ? `🔓 ${nameOf(v.crackedBy)} があけた！ +${v.results[v.r]?.pts ?? 0}点` : `🔓 ${nameOf(v.crackedBy)} cracked it! +${v.results[v.r]?.pts ?? 0}`)
            : (ja ? `時間切れ… 答えは ${v.answer}` : `Time's up… it was ${v.answer}`)}</div>
          {v.allClues && (
            <ul>{v.allClues.map((c, i) => <li key={i}>✔ {ja ? c.ja : c.en}</li>)}</ul>
          )}
          {room.status === "playing" && <div className="vt-next">{ja ? `次の金庫まで ${secs(v.nextAt)}秒` : `Next vault in ${secs(v.nextAt)}s`}</div>}
        </div>
      )}
    </div>
  );
}
