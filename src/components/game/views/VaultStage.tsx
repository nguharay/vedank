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
  const [entry, setEntry] = useState("");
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

  function press(d: string) {
    if (!playing) return;
    if (d === "⌫") { setEntry((e) => e.slice(0, -1)); haptic(5); return; }
    if (entry.length >= v.digits) return;
    if (!entry && d === "0") return;                      /* no leading zero */
    setEntry(entry + d); haptic(6);
  }
  function open() {
    if (!playing || entry.length !== v.digits || left <= 0) return;
    const n = Number(entry);
    if (v.wrong.some((w) => w.v === n)) { setEntry(""); setShake(Date.now()); return; }
    onMove("g", v.r, n);
    setEntry("");
    haptic(12);
  }

  const dials = Array.from({ length: v.digits }, (_, i) => (v.answer !== null ? String(v.answer)[i] : entry[i] ?? ""));
  const locked = v.solo ? v.clueCount - v.myClues.length : 0;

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
          {dials.map((d, i) => <span key={i} className={`vt-dial mono${d ? " set" : ""}`}>{d || "?"}</span>)}
        </div>
      </div>

      {v.phase === "play" ? (
        <>
          <div className="vt-clues">
            <div className="vt-head">{ja ? "🕵️ きみのヒント" : "🕵️ Your clues"}{!v.solo && <small>{ja ? "（みんなに読み上げよう）" : " (read them out to your team)"}</small>}</div>
            {v.myClues.map((c) => (
              <div key={c.i} className="vt-clue mine">
                <span>{ja ? c.ja : c.en}</span>
                {!v.solo && (c.shared
                  ? <em>{ja ? "共有ずみ" : "Shared"}</em>
                  : <button className="vt-share" disabled={!playing} onClick={() => { onMove("s", v.r, c.i); haptic(8); }}>{ja ? "みんなに見せる" : "Share"}</button>)}
              </div>
            ))}
            {Array.from({ length: locked }, (_, i) => (
              <div key={`l${i}`} className="vt-clue locked">{i === 0 && v.nextClueAt
                ? (ja ? `🔒 つぎのヒントまで ${secs(v.nextClueAt)}秒` : `🔒 Next clue in ${secs(v.nextClueAt)}s`)
                : "🔒"}</div>
            ))}
            {v.shared.map((c) => (
              <div key={`s${c.i}`} className="vt-clue team">
                <span>{ja ? c.ja : c.en}</span><em>{c.by === null ? (ja ? "🔓 自動" : "🔓 Auto") : nameOf(c.by)}</em>
              </div>
            ))}
            {!v.solo && (
              <div className="vt-holders">{ja ? `チームのヒントは全部で${v.clueCount}こ：` : `The team holds ${v.clueCount} clues: `}
                {v.holders.map((h) => `${nameOf(h.key)} ${h.n}`).join(ja ? "・" : ", ")}
                {v.nextOpenAt ? <b>{ja ? ` 🔓 ${secs(v.nextOpenAt)}秒後にヒントが1つ自動で開くよ` : ` 🔓 One more clue opens for everyone in ${secs(v.nextOpenAt)}s`}</b> : null}</div>
            )}
          </div>

          {v.fitsMine != null && v.fitsMine !== v.answer && (
            <div className="vt-fits">{ja
              ? `${v.fitsMine} はきみのヒントには合うけど、ちがったよ。友だちのヒントも見てみよう！`
              : `${v.fitsMine} fits your clues, but it is not it. Your team's clues rule it out. Ask them!`}</div>
          )}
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
            <button className="vt-key go" onClick={open} disabled={!playing || entry.length !== v.digits || left <= 0}>{ja ? "あける" : "Open"}</button>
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
