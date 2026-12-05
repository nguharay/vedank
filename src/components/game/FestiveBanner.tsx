"use client";

import { useEffect, useState } from "react";
import { daysToXmas } from "@/lib/season";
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
];

/* the Daily Challenge every day until Christmas: a streak as a present */
function xmasBody(now: number, lang: "en" | "ja", done: boolean) {
  const d = daysToXmas(now);
  if (d <= 0) return lang === "ja" ? "今日の毎日チャレンジで、自分にクリスマスプレゼントをあげよう！🎁" : "Give yourself a Christmas present: today's Daily Challenge! 🎁";
  if (lang === "ja") return `クリスマスまで毎日チャレンジを1日1回！毎日つづけて、連続記録をクリスマスプレゼントにしよう！🎁${done ? " 今日の分はクリア ✅" : ""}`;
  return `One Daily Challenge a day until Christmas! Keep it going and make your streak a Christmas present! 🎁${done ? " Today's done ✅" : ""}`;
}

function xmasTitle(now: number, lang: "en" | "ja") {
  const d = daysToXmas(now);
  /* the count stays on one line */
  if (d > 0) return lang === "ja" ? <>🎅 クリスマスまで <span className="nowrap">あと{d}日！</span></> : <>🎅 <span className="nowrap">{d} {d === 1 ? "day" : "days"}</span> to Christmas!</>;
  return lang === "ja" ? "🎅 メリークリスマス！" : "🎅 Merry Christmas!";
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

export function FestiveBanner({ lang, onDaily, dailyDone = false }: { lang: "en" | "ja"; onDaily?: () => void; dailyDone?: boolean }) {
  /* read once per mount; a page left open past midnight keeps it until reload */
  const [now] = useState(() => Date.now());
  const f = FESTIVALS.find((x) => now >= Date.parse(x.from) && now < Date.parse(x.until));
  if (!f) return null;
  const go = f.id.startsWith("xmas") && !!onDaily;
  return (
    /* the Christmas banner is a way into the Daily Challenge: tap anywhere on it */
    <div className={`festive-banner ${f.id}${go ? " go" : ""}`} role={go ? "button" : "note"} tabIndex={go ? 0 : undefined}
      onClick={go ? onDaily : undefined} onKeyDown={go ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onDaily?.(); } } : undefined}>
      <span className="festive-sparks" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i></span>
      <span className="festive-diya" aria-hidden="true">{f.icon ?? "🪔"}</span>
      {f.id.startsWith("xmas") && <MusicButton lang={lang} />}
      {go && <span className="festive-go" aria-hidden="true">›</span>}
      <div className="festive-body">
        <strong>{f.id.startsWith("xmas") ? xmasTitle(now, lang) : f.title[lang]}</strong>
        <span>{f.id.startsWith("xmas") ? xmasBody(now, lang, dailyDone) : f.body[lang]}</span>
        {f.link && <a className="festive-link" href={f.link.href} target="_blank" rel="noopener noreferrer">{f.link.label[lang]}</a>}
      </div>
    </div>
  );
}
