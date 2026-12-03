import { NextResponse } from "next/server";
import { auth } from "@/auth";

/* "/" is public: a shared link has to open the game, not a password form.
   The page itself decides what to render — the real app for a session, the
   guest game for anyone else. /try stays as a guaranteed-public entry that
   the service worker can cache for offline without ever risking a signed-in
   page being served back after a sign-out. */
const PUBLIC_PATHS = ["/", "/login", "/signup", "/forgot-password", "/try"];
// /admin is deliberately NOT public: it falls through to the signed-in check
// below, and the page itself then verifies the email is on the admin list.
// Signed-in visitors get bounced home from these — but not from
// forgot/reset-password, since resetting while logged in is reasonable.
const AUTH_ONLY_PATHS = ["/login", "/signup"];

export const proxy = auth((req) => {
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p) || pathname.startsWith("/reset-password/");
  const isAuthed = !!req.auth;

  if (!isAuthed && !isPublic) {
    const url = new URL("/login", req.nextUrl.origin);
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }
  if (isAuthed && AUTH_ONLY_PATHS.includes(pathname)) {
    return NextResponse.redirect(new URL("/", req.nextUrl.origin));
  }
  return NextResponse.next();
});

// Next.js still reads the matcher from an export literally named `config`
// (verified against the installed next@16.3.5 build analysis code) — despite
// the file being named proxy.ts and the handler being named `proxy`.
// Keep this list explicit rather than a negative-lookahead pattern —
// simpler to reason about, and avoids the whole app matching by accident.
export const config = {
  matcher: [
    /* "/" is public, so for the game's own server calls (every one checks
       the session itself) the proxy would only decode the session a second
       time. Rooms poll often, so skip it for them: page loads still go
       through here, which keeps the session cookie fresh. */
    { source: "/", missing: [{ type: "header", key: "next-action" }] },
    "/admin", "/classroom", "/r/:id*", "/c/:code*", "/try", "/login", "/signup", "/forgot-password", "/reset-password/:token*"],
};
