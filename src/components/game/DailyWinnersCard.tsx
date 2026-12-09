"use client";

import { useState } from "react";
import type { DailyWinners } from "@/lib/game/league";

/* ---- 🏆 Today's Daily Challenge winners ----
   Everyone who got all 10 right, fastest first. A player who has done it more
   than one day running wears a flame with the number of days, and a
   hand-drawn mark by the name that grows with the streak: a gold crown from
   3 days, a diamond crown from 6, a blazing crown from 10. Until someone
   wins today, yesterday's winners stay up with a nudge to be the first.
   Under it, a cheer for today's 9 out of 10 players. */
const SHOWN = 6;
const CROWN_STREAK = 3, DIAMOND_STREAK = 6, BLAZE_STREAK = 10;

const CROWN = "M3 16.5 L2.3 6.9 L7.3 10.7 L11.9 3.1 L16.2 10.3 L21.7 6.1 L20.7 16.9 Q12.2 18.3 3 16.5 Z";
/* a crown drawn by hand: wobbly points, a second pencil pass, gems.
   tier 1 gold (3+ days), 2 diamond (6+), 3 blazing (10+) */
function Crown({ ja, tier }: { ja: boolean; tier: 1 | 2 | 3 }) {
  const body = tier === 2 ? "#8FDBFF" : "#FFC83D";
  const tip = tier === 1 ? "#FF5A7A" : tier === 2 ? "#ffffff" : "#FF5A7A";
  const label = tier === 3 ? (ja ? "炎の王冠：10日以上れんぞく" : "Blazing crown: 10+ days in a row")
    : tier === 2 ? (ja ? "ダイヤの王冠：6日以上れんぞく" : "Diamond crown: 6+ days in a row")
    : (ja ? "王冠：3日以上れんぞく" : "Crown: 3+ days in a row");
  const big = tier === 3;
  return (
    <svg className={`dw-crown t${tier}`} viewBox={big ? "-2 -6 28 26" : "0 0 24 20"} width={big ? 26 : 22} height={big ? 24 : 18} role="img" aria-label={label}>
      {big && (
        /* the blaze behind the crown */
        <g className="dw-blaze">
          <path d="M1 16 Q-1.5 7 4 1.5 Q4.5 7 8 6.5 Q8.5 -0.5 12 -5 Q14 1.5 16.5 2 Q17.5 -2 20.5 -3.5 Q20 4 25 9 Q25.5 13 23 16 Z" fill="#FF7A2E" stroke="#1d1b33" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M5 15 Q4 9 7.5 8 Q8.5 11 11 9.5 Q12 4.5 13.5 3 Q15 8 17.5 8 Q18.5 6 20 5.5 Q20.5 10 21 15 Z" fill="#FFD23F" />
        </g>
      )}
      <path d={CROWN} fill={body} stroke="#1d1b33" strokeWidth="1.5" strokeLinejoin="round" />
      <path d={CROWN} fill="none" stroke="#1d1b33" strokeWidth=".7" strokeLinejoin="round" opacity=".45" transform="translate(.5 .35) rotate(-1.5 12 10)" />
      <path d="M3.5 14.1 Q12.3 15.7 20.9 14.3" fill="none" stroke="#1d1b33" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M5 12.2 Q7 11.6 8.4 12.6" fill="none" stroke="#fff" strokeWidth=".9" strokeLinecap="round" opacity=".8" />
      {tier === 2 ? (
        /* diamonds on the tips, facets on the band */
        <>
          {[[2.3, 6.9], [11.9, 3.1], [21.7, 6.1]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 2.2} L${x + 1.7} ${y} L${x} ${y + 2.2} L${x - 1.7} ${y} Z`} fill={tip} stroke="#1d1b33" strokeWidth=".8" strokeLinejoin="round" />
          ))}
          <path d="M7.6 13.1 L9 11.7 L10.4 13.1 M13.6 13.1 L15 11.7 L16.4 13.1" fill="none" stroke="#1d1b33" strokeWidth=".7" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="2.3" cy="6.9" r="1.5" fill={tip} stroke="#1d1b33" strokeWidth=".8" />
          <circle cx="11.9" cy="3.1" r="1.6" fill={tier === 3 ? "#4FA3FF" : tip} stroke="#1d1b33" strokeWidth=".8" />
          <circle cx="21.7" cy="6.1" r="1.5" fill={tier === 3 ? "#9AD35B" : tip} stroke="#1d1b33" strokeWidth=".8" />
        </>
      )}
      <path d="M12.1 10.6 L13.4 12.3 L12.1 13.9 L10.8 12.3 Z" fill={tier === 2 ? "#ffffff" : "#4FA3FF"} stroke="#1d1b33" strokeWidth=".8" strokeLinejoin="round" />
      {tier >= 2 && <path className="dw-spark" d="M22.5 0.5 l.7 1.6 1.6.7 -1.6.7 -.7 1.6 -.7 -1.6 -1.6 -.7 1.6 -.7 Z" fill="#fff" stroke="#1d1b33" strokeWidth=".5" />}
    </svg>
  );
}
const crownTier = (streak: number): 0 | 1 | 2 | 3 => (streak >= BLAZE_STREAK ? 3 : streak >= DIAMOND_STREAK ? 2 : streak >= CROWN_STREAK ? 1 : 0);

export function DailyWinnersCard({ data, ja, onPlay, loading }: {
  data: DailyWinners | null; ja: boolean;
  /* the list has been asked for and is not back yet: grey placeholder rows */
  loading?: boolean;
  /* shown as a "Play" button while the viewer has not played today */
  onPlay?: () => void;
}) {
  const [all, setAll] = useState(false);
  if (!data && loading) {
    return (
      <div className="dw-card dw-skel" role="status" aria-label={ja ? "読み込み中" : "Loading"}>
        <div className="dw-head"><span className="dw-cup" aria-hidden="true">🏆</span><span className="dw-titles"><i className="skel" style={{ width: "62%" }} /><i className="skel skel-thin" style={{ width: "84%" }} /></span></div>
        {[70, 52, 61].map((w, i) => <div key={i} className="dw-row skel-row"><i className="skel skel-dot" /><i className="skel" style={{ width: `${w}%` }} /><i className="skel skel-end" /></div>)}
      </div>
    );
  }
  if (!data) return null;
  const { winners, isToday } = data;
  const list = all ? winners : winners.slice(0, SHOWN);
  const more = winners.length - list.length;
  const close = data.close ?? [];
  return (
    <>
    <div className="dw-card" role="region" aria-label={ja ? "チャレンジの勝者" : "Challenge winners"}>
      <div className="dw-head">
        <span className="dw-cup" aria-hidden="true">🏆</span>
        <span className="dw-titles">
          <b>{isToday ? (ja ? "今日のチャレンジ勝者" : "Today's challenge winners") : (ja ? "きのうのチャレンジ勝者" : "Yesterday's challenge winners")}</b>
          <small>{winners.length === 0
            ? (ja ? "まだいないよ。10問ぜんぶ正解で名前がのる！" : "No one yet. Get all 10 right to see your name here!")
            : !isToday
              ? (ja ? "今日はまだだれも全問正解していないよ。1番のりしよう！" : "No one has 10 out of 10 yet today. Be the first!")
              : (ja ? "10問ぜんぶ正解した人たち" : "Everyone who got all 10 right")}</small>
        </span>
        {onPlay && <button className="dw-play" onClick={onPlay}>{ja ? "挑戦" : "Play"} ▶</button>}
      </div>
      {winners.length > 0 && (
        <ol className="dw-list">
          {list.map((w, i) => (
            <li key={w.userId} className={`dw-row${w.isMe ? " me" : ""}`}>
              <span className="dw-pos mono">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
              {crownTier(w.streak) > 0 && <Crown ja={ja} tier={crownTier(w.streak) as 1 | 2 | 3} />}
              {w.isMe ? <span className="dw-name lb-you"><b>{ja ? "あなた" : "YOU"}</b><small>{w.name}</small></span> : <span className="dw-name">{w.name}</span>}
              {w.streak > 1 && (
                <span className="dw-streak" title={ja ? `${w.streak}日れんぞく` : `${w.streak} days in a row`}>
                  🔥 <b className="mono">{w.streak}</b> {ja ? "日れんぞく" : "days in a row"}
                </span>
              )}
              <span className="dw-time mono">{w.secs}{ja ? "秒" : "s"}</span>
            </li>
          ))}
        </ol>
      )}
      {(more > 0 || all) && winners.length > SHOWN && (
        <button className="dw-more" onClick={() => setAll((v) => !v)}>
          {all ? (ja ? "とじる" : "Show less") : (ja ? `ほか${more}人を見る` : `Show ${more} more`)}
        </button>
      )}
    </div>
    {close.length > 0 && (
      <div className="dw-close" role="region" aria-label={ja ? "おしい！9問正解" : "So close: 9 out of 10"}>
        <div className="dw-close-head">
          <span aria-hidden="true">👏</span>
          <span className="dw-titles">
            <b>{isToday ? (ja ? "おしい！10問中9問正解" : "So close! 9 out of 10") : (ja ? "今日のおしい人：10問中9問正解" : "Today so far: 9 out of 10")}</b>
            <small>{ja ? "よくがんばったね。あと1問で勝者！" : "Great effort today. One more and you're a winner!"}</small>
          </span>
        </div>
        <ul className="dw-close-list">
          {close.map((c) => (
            <li key={c.userId} className={c.isMe ? "me" : undefined}>{c.isMe ? (ja ? "あなた" : "YOU") : c.name}</li>
          ))}
        </ul>
      </div>
    )}
    </>
  );
}
