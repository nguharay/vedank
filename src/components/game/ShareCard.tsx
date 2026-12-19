"use client";
import { BrandIcon, BRAND_LABEL, SHARE_BRANDS, type Brand } from "@/components/BrandIcon";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LangCode, UIDict } from "./i18n";
import { StreakIcon } from "./StreakIcon";
import { SITE_URL } from "@/lib/site";

export type ShareStats = {
  level: number;
  rank: string;
  lessons: number;          /* lesson stages cleared … */
  lessonsTotal: number;     /* … out of this many */
  cards: number;            /* Great Minds cards collected … */
  cardsTotal: number;
  dailyStreak: number;
  bestStreakEver: number;
  blitzBest: number;
  bossClears: number;
  solvedCount: number;
  totalPuzzles: number;
};

/* Which stat the sheet opens on — drives the big headline number. */
export type ShareFocus = "level" | "lessons" | "cards" | "streak" | "blitz" | "bosses" | "puzzles";

type Tile = { key: ShareFocus; icon: React.ReactNode; label: string; value: string };

function tilesFor(s: ShareStats, t: UIDict): Tile[] {
  return [
    { key: "level", icon: "⭐", label: t.share.statLevel, value: `${s.level}` },
    { key: "lessons", icon: "📘", label: t.share.statLessons, value: `${s.lessons}/${s.lessonsTotal}` },
    { key: "cards", icon: "🃏", label: t.share.statCards, value: `${s.cards}/${s.cardsTotal}` },
    { key: "streak", icon: <StreakIcon lit size="1em" />, label: t.share.statStreak, value: `${s.dailyStreak}` },
    { key: "blitz", icon: "⚡", label: t.share.statBlitz, value: `${s.blitzBest}` },
    { key: "bosses", icon: "👹", label: t.share.statBosses, value: `${s.bossClears}` },
    { key: "puzzles", icon: "🧩", label: t.share.statPuzzles, value: `${s.solvedCount}/${s.totalPuzzles}` },
  ];
}

/* The sentence that actually gets posted. Each stat gets its own brag line so a
   shared streak doesn't read like a shared blitz score. */
function blurbFor(focus: ShareFocus, s: ShareStats, t: UIDict, lang: LangCode): string {
  const ja = lang === "ja";
  switch (focus) {
    case "blitz":
      return t.share.blitzBlurb(s.blitzBest);
    case "streak":
      return ja
        ? `インド式数学ゲームを${s.dailyStreak}日連続で学習中です！🪔`
        : `I'm on a ${s.dailyStreak}-day streak on VedAnk Sprint! 🪔`;
    case "lessons":
      return ja
        ? `インド式数学のレッスンを${s.lessons}こクリアしました！📘`
        : `I've cleared ${s.lessons} Vedic maths lessons on VedAnk Sprint! 📘`;
    case "cards":
      return ja
        ? `偉人カードを${s.cards}まい集めました！🃏 ぜんぶで${s.cardsTotal}まい`
        : `I've collected ${s.cards} of ${s.cardsTotal} Great Minds cards on VedAnk Sprint! 🃏`;
    case "bosses":
      return ja
        ? `インド式数学ゲームでボスを${s.bossClears}体倒しました！👹`
        : `I've conquered ${s.bossClears} boss stages on VedAnk Sprint! 👹`;
    case "puzzles":
      return ja
        ? `マッチ棒パズルを${s.solvedCount}/${s.totalPuzzles}問クリアしました！🧩`
        : `I've solved ${s.solvedCount} of ${s.totalPuzzles} matchstick puzzles on VedAnk Sprint! 🧩`;
    default:
      return t.share.blurb(s.level, s.rank);
  }
}

export function ShareSheet({
  open,
  onClose,
  stats,
  focus,
  onFocus,
  lang,
  t,
}: {
  open: boolean;
  onClose: () => void;
  stats: ShareStats;
  focus: ShareFocus;
  onFocus: (f: ShareFocus) => void;
  lang: LangCode;
  t: UIDict;
}) {
  /* remembering which stat was copied lets "Copied!" clear itself when the
     focus changes, with no effect syncing a second piece of state */
  const [copiedFor, setCopiedFor] = useState<ShareFocus | null>(null);
  const [sharing, setSharing] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const tiles = useMemo(() => tilesFor(stats, t), [stats, t]);
  const active = tiles.find((x) => x.key === focus) || tiles[0];
  const blurb = blurbFor(focus, stats, t, lang);
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  /* The link carries the stats, so /s renders the matching Open Graph card and
     every platform unfurls a picture rather than a bare URL. */
  const cardParams = useMemo(() => {
    const p = new URLSearchParams();
    p.set("f", focus);
    p.set("v", (tiles.find((x) => x.key === focus) ?? tiles[0]).value);
    if (stats.rank) p.set("s", `${t.share.statLevel} ${stats.level} · ${stats.rank}`);
    if (lang === "ja") p.set("l", "ja");
    return p.toString();
  }, [focus, tiles, stats.level, stats.rank, t.share.statLevel, lang]);

  const shareUrl = origin ? `${SITE_URL}/s?${cardParams}` : "";
  const shareText = `${blurb}`;
  const copied = copiedFor === focus;

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  /* Try to send the actual picture, not just a sentence. Where files are
     supported the recipient sees the card inline; where they are not, the link
     still unfurls into the same image via /s. */
  async function nativeShare() {
    if (typeof navigator === "undefined" || !navigator.share) {
      copy();
      return;
    }
    setSharing(true);
    try {
      let file: File | null = null;
      try {
        const res = await fetch(`/api/share-card?${cardParams}`);
        if (res.ok) {
          const blob = await res.blob();
          file = new File([blob], "vedank-sprint.png", { type: blob.type || "image/png" });
        }
      } catch {
        /* no card, no problem — the text-and-link share below still works */
      }

      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: t.share.title, text: shareText, files: [file] });
      } else {
        await navigator.share({ title: t.share.title, text: shareText, url: shareUrl });
      }
    } catch {
      /* dismissed, or refused — leave the sheet as it was */
    } finally {
      setSharing(false);
    }
  }

  /* Downloading it is the fallback that always works: save the card, then post
     it wherever you like. */
  async function saveCard() {
    try {
      const res = await fetch(`/api/share-card?${cardParams}`);
      if (!res.ok) return;
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "vedank-sprint.png";
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  }

  async function copy() {
    const full = shareUrl ? `${shareText} ${shareUrl}` : shareText;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedFor(focus);
      setTimeout(() => setCopiedFor(null), 1800);
    } catch {
      /* clipboard blocked (insecure origin / permission) — the text stays selectable on the card */
    }
  }

  const enc = encodeURIComponent(`${shareText}`);
  const encUrl = encodeURIComponent(shareUrl);
  /* Instagram and TikTok have no share link: the text is copied first (see onClick below) */
  const HREF: Record<Brand, string> = {
    line: `https://social-plugins.line.me/lineit/share?url=${encUrl}&text=${enc}`,
    tiktok: "https://www.tiktok.com/",
    whatsapp: `https://wa.me/?text=${encodeURIComponent(shareUrl ? `${shareText} ${shareUrl}` : shareText)}`,
    instagram: "https://www.instagram.com/",
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}&quote=${enc}`,
  };
  const networks = SHARE_BRANDS[lang === "ja" ? "ja" : "en"].map((id) => ({ id, label: BRAND_LABEL[id], href: HREF[id] }));

  return (
    <>
      <div className="menu-overlay share-overlay" onClick={onClose} />
      <div className="share-sheet" role="dialog" aria-modal="true" aria-label={t.share.title}>
        <div className="share-sheet-head">
          <div>
            <div className="share-sheet-title">{t.share.title}</div>
            <div className="share-sheet-sub">{t.share.subtitle}</div>
          </div>
          <button ref={closeRef} className="share-close" onClick={onClose} aria-label={t.share.close}>
            ✕
          </button>
        </div>

        {/* The generated card itself, so what you see is exactly what gets sent. */}
        {origin && (
          <img
            className="share-poster-img"
            src={`/api/share-card?${cardParams}`}
            alt={shareText}
            width={1200}
            height={630}
          />
        )}

        {/* the poster: big focused number, then the rest of the run */}
        <div className="share-poster share-poster-compact">
          <div className="share-poster-brand">
            <img src="/brand/vedank-mark.png" alt="" />
            <span>{t.home.brand}</span>
          </div>
          <div className="share-poster-big">
            <span className="share-poster-icon" aria-hidden="true">{active.icon}</span>
            <span className="share-poster-num mono">{active.value}</span>
          </div>
          <div className="share-poster-label">{active.label}</div>
          <div className="share-poster-rank">
            {t.share.statLevel} {stats.level} · {stats.rank}
          </div>
        </div>

        <div className="share-tiles" role="group" aria-label={t.share.tapHint}>
          {tiles.map((tile) => (
            <button
              key={tile.key}
              className={`share-tile${tile.key === focus ? " active" : ""}`}
              onClick={() => onFocus(tile.key)}
              aria-pressed={tile.key === focus}
            >
              <span className="share-tile-ico" aria-hidden="true">{tile.icon}</span>
              <span className="share-tile-num mono">{tile.value}</span>
              <span className="share-tile-lab">{tile.label}</span>
            </button>
          ))}
        </div>

        <p className="share-blurb">{shareText}</p>

        <div className="share-actions">
          <button className="btn btn-primary share-primary" onClick={nativeShare} disabled={sharing}>
            {sharing ? "…" : `📤 ${t.share.shareBtn}`}
          </button>
          <button className="btn btn-ghost share-copy" onClick={copy}>
            {copied ? `⭕ ${t.share.copied}` : `📋 ${t.share.copy}`}
          </button>
        </div>
        <button className="share-save" onClick={saveCard}>
          🖼️ {lang === "ja" ? "画像を保存" : "Save the image"}
        </button>

        <div className="share-networks">
          {networks.map((n) => (
            <a
              key={n.id}
              className={`share-net share-net-${n.id}`}
              href={n.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={n.label}
              title={n.label}
              onClick={n.id === "instagram" || n.id === "tiktok" ? () => { void copy(); } : undefined}
            >
              <BrandIcon brand={n.id} size={44} />
            </a>
          ))}
        </div>
      </div>
    </>
  );
}
