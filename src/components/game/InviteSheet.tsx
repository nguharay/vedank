"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { track } from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";
import { BrandIcon, type Brand } from "@/components/BrandIcon";

/* ---------- invite a friend ----------
   The app's link, sent any way the player likes: the phone's own share menu
   first, then (English) WhatsApp / Instagram / Facebook / SMS / email or
   (Japanese) LINE / TikTok / Instagram / Facebook / SMS / email, a copy
   button, and a QR code for a friend standing right there. Every link is
   tagged ?utm_source=invite&utm_medium=<channel>, so the activity sheet shows
   which channel brought each new player in ("came from: invite/line"). */

type Channel = { id: string; label: string; icon: string; brand?: Brand; color: string; href: (text: string, url: string) => string; copyFirst?: boolean; only?: "en" | "ja" };

const CHANNELS: Channel[] = [
  /* LINE and TikTok for the Japanese edition, WhatsApp for English */
  { id: "line", label: "LINE", icon: "", brand: "line", color: "#06C755", href: (t, u) => `https://line.me/R/msg/text/?${encodeURIComponent(`${t}\n${u}`)}`, only: "ja" },
  /* TikTok and Instagram have no "share this text" link: the message is
     copied first, then the app opens to paste it into a DM, story or bio */
  { id: "tiktok", label: "TikTok", icon: "", brand: "tiktok", color: "#111111", href: () => "https://www.tiktok.com/", copyFirst: true, only: "ja" },
  { id: "whatsapp", label: "WhatsApp", icon: "", brand: "whatsapp", color: "#25D366", href: (t, u) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}`, only: "en" },
  { id: "instagram", label: "Instagram", icon: "", brand: "instagram", color: "#E1306C", href: () => "https://www.instagram.com/", copyFirst: true },
  { id: "facebook", label: "Facebook", icon: "", brand: "facebook", color: "#1877F2", href: (_t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
  { id: "sms", label: "SMS", icon: "✉️", color: "#34C759", href: (t, u) => `sms:?&body=${encodeURIComponent(`${t} ${u}`)}` },
  { id: "email", label: "Email", icon: "📧", color: "#EA4335", href: (t, u) => `mailto:?subject=${encodeURIComponent(t.split(/[!！]/)[0] || t)}&body=${encodeURIComponent(`${t}\n\n${u}`)}` },
];

export function InviteSheet({ lang, onClose, extra }: { lang: "en" | "ja"; onClose: () => void; extra?: string }) {
  const ja = lang === "ja";
  const [origin, setOrigin] = useState("");
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState<string | null>(null);

  const linkFor = (channel: string) => (origin ? `${origin}/?utm_source=invite&utm_medium=${channel}` : "");
  const text = (ja
    ? "インド式数学のゲームで一緒にあそぼう！🥷 暗算でモンスターをたおすよ。\n✨ 完全無料！今すぐ無料登録してはじめよう👇"
    : "Play this Vedic maths game with me! 🥷 Beat monsters with mental maths.\n✨ It's 100% free, sign up free and start now 👇")
    + (extra ? `\n${extra}` : "");

  useEffect(() => {
    const o = SITE_URL;
    let live = true;
    QRCode.toString(`${o}/?utm_source=invite&utm_medium=qr`, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1d1b33", light: "#ffffff" } })
      .then((svg) => { if (live) { setQr(svg); setOrigin(o); } })
      .catch(() => { if (live) setOrigin(o); });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { live = false; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  async function nativeShare() {
    track("invite_share", { channel: "share-menu" });
    const url = linkFor("share");
    try {
      if (navigator.share) { await navigator.share({ title: ja ? "インド式数学ゲーム" : "Vedic Maths game", text, url }); return; }
    } catch { return; }
    void copy();
  }
  async function copy() {
    track("invite_share", { channel: "copy" });
    try {
      await navigator.clipboard.writeText(`${text} ${linkFor("copy")}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <>
      <div className="menu-overlay share-overlay" onClick={onClose} />
      <div className="share-sheet invite-sheet" role="dialog" aria-modal="true" aria-label={ja ? "友だちを招待" : "Invite friends"}>
        <div className="share-sheet-head">
          <div>
            <div className="share-sheet-title">🎁 {ja ? "友だちを招待" : "Invite friends"}</div>
            <div className="share-sheet-sub">{ja ? "いっしょにやると、もっと楽しい！" : "It's more fun together!"}</div>
          </div>
          <button className="share-close" onClick={onClose} aria-label={ja ? "とじる" : "Close"}>✕</button>
        </div>

        <p className="invite-text">{text}</p>

        <button className="btn btn-primary invite-main" onClick={nativeShare}>📤 {ja ? "シェアする" : "Share"}</button>

        <div className="invite-grid">
          {CHANNELS.filter((c) => !c.only || c.only === lang).map((c) => (
            <a
              key={c.id}
              className="invite-ch"
              href={origin ? c.href(text, linkFor(c.id)) : "#"}
              target={c.id === "sms" || c.id === "email" ? undefined : "_blank"}
              rel="noopener noreferrer"
              onClick={() => {
                track("invite_share", { channel: c.id });
                if (c.copyFirst) {
                  navigator.clipboard?.writeText(`${text} ${linkFor(c.id)}`).catch(() => {});
                  setPasted(c.label);
                  setTimeout(() => setPasted(null), 4000);
                }
              }}
            >
              {c.brand
                ? <span className="invite-ch-ico brand"><BrandIcon brand={c.brand} size={48} /></span>
                : <span className="invite-ch-ico" style={{ background: c.color }}>{c.icon}</span>}
              <span className="invite-ch-lab">{c.label}</span>
            </a>
          ))}
          <button className="invite-ch" onClick={copy}>
            <span className="invite-ch-ico" style={{ background: "#7a58c0" }}>{copied ? "⭕" : "🔗"}</span>
            <span className="invite-ch-lab">{copied ? (ja ? "コピーした" : "Copied") : (ja ? "リンクをコピー" : "Copy link")}</span>
          </button>
        </div>

        {pasted && (
          <div className="invite-pasted">📋 {ja ? `メッセージをコピーしたよ！${pasted}で貼りつけて送ってね` : `Message copied! Paste it into a ${pasted} DM or story`}</div>
        )}
        <div className="invite-qr-row">
          <div className="invite-qr" dangerouslySetInnerHTML={{ __html: qr }} aria-label="QR" />
          <div className="invite-qr-text">
            <b>{ja ? "近くの友だちに" : "Friend next to you?"}</b>
            <span>{ja ? "このQRコードをスマホのカメラで読みこんでもらおう" : "Let them scan this with their phone camera"}</span>
          </div>
        </div>
      </div>
    </>
  );
}
