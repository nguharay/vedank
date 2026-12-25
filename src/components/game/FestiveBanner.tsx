"use client";

import { useEffect, useState } from "react";
import { daysToNewYear, daysToXmas, isXmasMusicDay } from "@/lib/season";
import { XmasVillage } from "./XmasScene";
import { onXmasMusic, toggleXmasMusic, xmasMusicOn } from "./xmasMusic";

/* A greeting at the very top of Home for a festival, shown only inside its
   window (Japan time) and gone by itself afterwards. */
type Festival = {
  id: string; from: string; until: string; title: { en: string; ja: string }; body: { en: string; ja: string };
  /* an optional button: a short label, never the bare URL */
  link?: { href: string; label: { en: string; ja: string } };
  icon?: string;
};

const FESTIVALS: Festival[] = [
  {
    id: "diwali-2026",
    /* Diwali (Lakshmi Puja) is 8 Nov 2026: shown that day and the next */
    from: "2026-11-08T00:00:00+09:00",
    until: "2026-11-10T00:00:00+09:00",
    title: {
      en: "Happy Diwali! दीपावली (Diwali)",
      ja: "Happy Diwali! दीपावली（ディワリ）おめでとう！",
    },
    body: {
      en: "Diwali is the Indian festival that celebrates light over darkness, good over evil, and knowledge over ignorance. ✨",
      ja: "ディワリは、光が闇に、善が悪に、そして知恵が無知に勝つことを祝うインドのお祭りです。✨",
    },
    link: { href: "https://www.instagram.com/vedankac/", label: { en: "📸 @vedankac on Instagram", ja: "📸 Instagramで見る @vedankac" } },
  },
  {
    id: "xmas-2026",
    from: "2026-12-01T00:00:00+09:00",
    until: "2026-12-27T00:00:00+09:00",
    icon: "🎄",
    /* the title and the words (with the count of days) are filled in below */
    title: { en: "", ja: "" },
    body: { en: "", ja: "" },
  },
  {
    id: "ny-2027",
    /* the last days of the year, counted down, then the first three days */
    from: "2026-12-27T00:00:00+09:00",
    until: "2027-01-04T00:00:00+09:00",
    icon: "🎍",
    title: { en: "", ja: "" },
    body: { en: "", ja: "" },
  },
];
const NEW_YEAR = Date.parse("2027-01-01T00:00:00+09:00");

/* the Daily Challenge every day until Christmas: a streak as a present */
function xmasBody(now: number, lang: "en" | "ja", done: boolean) {
  const d = daysToXmas(now);
  if (d < 0) return lang === "ja" ? "連続記録をつづけて、新年をむかえよう！✨" : "Keep your streak going into the New Year. ✨";
  if (d === 0 && done) return lang === "ja" ? "プレゼント、ゲット！✅ つぎは家族といっしょに遊ぼう。🎄" : "Present opened! ✅ Now challenge your family to a game. 🎄";
  if (d === 0) return lang === "ja" ? "今年もたくさん遊んでくれてありがとう。今日の毎日チャレンジは、わたしたちからのプレゼント！🎁" : "Thank you for playing with us this year. Today's Daily Challenge is our present to you! 🎁";
  if (lang === "ja") return `クリスマスまで毎日チャレンジを1日1回！毎日つづけて、連続記録をクリスマスプレゼントにしよう！🎁${done ? " 今日の分はクリア ✅" : ""}`;
  return `One Daily Challenge a day until Christmas! Keep it going and make your streak a Christmas present! 🎁${done ? " Today's done ✅" : ""}`;
}

function xmasTitle(now: number, lang: "en" | "ja") {
  const d = daysToXmas(now);
  /* the count stays on one line */
  if (d > 0) return lang === "ja" ? <>🎅 クリスマスまで <span className="nowrap">あと{d}日！</span></> : <>🎅 <span className="nowrap">{d} {d === 1 ? "day" : "days"}</span> to Christmas!</>;
  if (d < 0) return lang === "ja" ? "クリスマスは楽しかった？" : "Hope you had a lovely Christmas!";
  return lang === "ja" ? "🎅 メリークリスマス！" : "🎅 Merry Christmas!";
}

/* 27 to 31 December counts down to the New Year; 1 to 3 January greets it */
function nyTitle(now: number, lang: "en" | "ja") {
  if (now >= NEW_YEAR) return lang === "ja" ? "🌅 あけましておめでとう！" : "🌅 Happy New Year!";
  const d = daysToNewYear(now);
  return lang === "ja" ? <>2027年まで <span className="nowrap">あと{d}日！</span></> : <><span className="nowrap">{d} {d === 1 ? "day" : "days"}</span> to 2027!</>;
}
function nyBody(now: number, lang: "en" | "ja", done: boolean) {
  const tick = done ? (lang === "ja" ? " 今日の分はクリア ✅" : " Today's done ✅") : "";
  if (now >= NEW_YEAR) return (lang === "ja" ? "2027年さいしょのチャレンジに挑戦しよう！" : "Start 2027 with your first challenge.") + tick;
  return (lang === "ja" ? "毎日チャレンジで、今年をしめくくろう。" : "One Daily Challenge a day to finish the year strong.") + tick;
}

/* the Christmas music switch */
function MusicButton({ lang }: { lang: "en" | "ja" }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const t0 = setTimeout(() => setOn(xmasMusicOn()), 0); const off = onXmasMusic(setOn); return () => { clearTimeout(t0); off(); }; }, []);
  return (
    <button className={`festive-note${on ? " on" : ""}`} aria-pressed={on} onClick={(e) => { e.stopPropagation(); toggleXmasMusic(); }}
      aria-label={on ? (lang === "ja" ? "音楽をとめる" : "Stop the music") : (lang === "ja" ? "クリスマスの音楽" : "Christmas music")}
      title={on ? (lang === "ja" ? "音楽をとめる" : "Stop the music") : (lang === "ja" ? "クリスマスの音楽" : "Christmas music")}>
      {on ? "🔇" : "🎵"}
    </button>
  );
}

export function FestiveBanner({ lang, onDaily, onGames, dailyDone = false }: { lang: "en" | "ja"; onDaily?: () => void; onGames?: () => void; dailyDone?: boolean }) {
  /* read once per mount; a page left open past midnight keeps it until reload */
  const [now] = useState(() => Date.now());
  const f = FESTIVALS.find((x) => now >= Date.parse(x.from) && now < Date.parse(x.until));
  if (!f) return null;
  const xmas = f.id.startsWith("xmas"), ny = f.id.startsWith("ny");
  /* on Christmas Day, once the challenge is done, the banner leads to the games */
  const open = xmas && dailyDone && daysToXmas(now) === 0 && onGames ? onGames : onDaily;
  const go = (xmas || ny) && !!open;
  return (
    /* the Christmas and New Year banner is a way into the Daily Challenge: tap anywhere on it */
    <div className={`festive-banner ${f.id}${go ? " go" : ""}`} role={go ? "button" : "note"} tabIndex={go ? 0 : undefined}
      onClick={go ? open : undefined} onKeyDown={go ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open?.(); } } : undefined}>
      <span className="festive-sparks" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i></span>
      {xmas ? <XmasVillage /> : <span className="festive-diya" aria-hidden="true">{f.icon ?? "🪔"}</span>}
      {xmas && isXmasMusicDay(now) && <MusicButton lang={lang} />}
      {go && <span className="festive-go" aria-hidden="true">›</span>}
      <div className="festive-body">
        <strong>{xmas ? xmasTitle(now, lang) : ny ? nyTitle(now, lang) : f.title[lang]}</strong>
        <span>{xmas ? xmasBody(now, lang, dailyDone) : ny ? nyBody(now, lang, dailyDone) : f.body[lang]}</span>
        {f.link && <a className="festive-link" href={f.link.href} target="_blank" rel="noopener noreferrer">{f.link.label[lang]}</a>}
      </div>
    </div>
  );
}
