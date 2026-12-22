import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./realistic.css";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { Analytics } from "@/components/Analytics";
import { SITE_URL } from "@/lib/site";

/* The link preview is the first thing a Japanese player sees — it has to sell
   the idea before they ever reach the login screen, so the copy here is
   Japanese-first with the English line kept underneath. */
const TITLE = "インド式数学ゲーム｜考えて、ひらめいて、挑戦しよう！";
const DESCRIPTION =
  "インド式数学を覚えるアプリではなく、数学の「見方」を発見するゲーム。" +
  "古代の計算法を、14のスートラとマッチ棒パズルで。" +
  "A game that doesn't just teach Indian calculation methods, it teaches you to see mathematics differently.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  icons: {
    icon: "/brand/vedank-mark.png",
    apple: "/brand/apple-icon.png",
  },
  appleWebApp: { capable: true, title: "インド式数学ゲーム", statusBarStyle: "default" },
  openGraph: {
    type: "website",
    locale: "ja_JP",
    alternateLocale: ["en_US"],
    siteName: "VedAnk Sprint",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/brand/og-ja.png", width: 1200, height: 630, alt: "インド式数学ゲーム" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/brand/og-ja.png"],
  },
};

/* Tints the phone's status bar to the game's paper in standalone mode. */
export const viewport: Viewport = {
  themeColor: "#FFF7E8",
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    /* translate="no": browser auto-translation (Chrome's Google Translate)
       rewrote the numbers inside the maths games — "22" became "twenty two"
       and crossword totals came out wrong. The app has its own 日本語 /
       English switch, so the page opts out of machine translation. */
    <html lang="ja" translate="no" suppressHydrationWarning>
      <head>
        {/* the theme is set before the first paint, so the page never flashes
            bright at night: the saved choice, or by the clock (dark 18:00 to
            6:00). useTheme.ts keeps it in step afterwards. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("sutraSprint.theme2");if(t!=="light"&&t!=="dark"){var h=new Date().getHours();t=h>=18||h<6?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}` }} />
        <meta name="google" content="notranslate" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Nunito:wght@500;600;700;800;900&family=Caladea:wght@400;700&family=Rubik+Mono+One&family=Delius&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ServiceWorkerRegistrar />
        <Analytics />
        {children}
      </body>
    </html>
  );
}
