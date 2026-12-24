import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  /* Other websites may not show the game inside their own page. Our own
     vedankacademy.com pages still can. */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors 'self' https://vedankacademy.com https://*.vedankacademy.com",
          },
        ],
      },
      /* Game pictures stay on the phone for a week instead of being re-checked
         with the server on every view. Give a changed picture a new name. */
      { source: "/games/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
    ];
  },
  /* One public address: pages on the old vedank.vercel.app move to
     game.vedankacademy.com, so a sign-in on one is never missing on the other.
     Kept out on purpose: /api (the reminder cron and other background calls
     don't follow redirects), /sw.js (browsers refuse a redirected service
     worker) and /_next internals. */
  async redirects() {
    return [
      {
        source: "/:path((?!api/|sw\\.js$|_next/).*)",
        has: [{ type: "host", value: "vedank.vercel.app" }],
        destination: "https://game.vedankacademy.com/:path",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
