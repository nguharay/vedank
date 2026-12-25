/* ---------- the store apps (iOS / Android) ----------
   The apps (app/vedank-mobile, Capacitor) open this very site, and Capacitor
   puts a bridge on the page: window.Capacitor, with the phone's own features
   under Capacitor.Plugins. In a browser none of this exists and every helper
   here quietly does nothing, so the site needs no separate build. */

type Plugin = Record<string, (...a: unknown[]) => Promise<unknown>> & { addListener?: (e: string, f: (...a: unknown[]) => void) => unknown };
type Cap = { isNativePlatform?: () => boolean; getPlatform?: () => string; Plugins?: Record<string, Plugin> };

const cap = (): Cap | null => (typeof window === "undefined" ? null : ((window as unknown as { Capacitor?: Cap }).Capacitor ?? null));
export const isNativeApp = () => !!cap()?.isNativePlatform?.();
const plugin = (name: string): Plugin | null => (isNativeApp() ? cap()?.Plugins?.[name] ?? null : null);

/* a buzz: iPhones have no navigator.vibrate, so in the app use the real engine */
export function nativeHaptic(pattern: number | number[]): boolean {
  const h = plugin("Haptics");
  if (!h) return false;
  const ms = Array.isArray(pattern) ? pattern.reduce((a, b) => a + b, 0) : pattern;
  const run = Array.isArray(pattern) && pattern.length > 1
    ? h.notification({ type: "SUCCESS" })
    : h.impact({ style: ms >= 30 ? "HEAVY" : ms >= 15 ? "MEDIUM" : "LIGHT" });
  run.catch(() => {});
  return true;
}

/* Android's back button walks the app's own history (each screen pushes a
   step); on Home it leaves the app instead of cycling old steps. */
let atHome = true;
export function setNativeAtHome(v: boolean) { atHome = v; }
let tapWired = false;
/* a tap on the app's own daily reminder opens the Daily Challenge */
function wireReminderTap() {
  const ln = plugin("LocalNotifications");
  if (!ln?.addListener || tapWired) return;
  tapWired = true;
  ln.addListener("localNotificationActionPerformed", () => {
    setTimeout(() => window.dispatchEvent(new CustomEvent("vedank:go", { detail: "/?go=daily" })), 350);
  });
}
let backWired = false;
function wireBack() {
  const app = plugin("App");
  if (!app?.addListener || backWired) return;
  backWired = true;
  app.addListener("backButton", () => {
    if (atHome) app.exitApp().catch(() => {});
    else window.history.back();
  });
}

/* One gentle reminder a day at 17:00 for the Daily Challenge. Asked for once
   (Android 13+ and iOS need the player's OK); if they say no, never again. */
const REMIND_ID = 7001;
const ASKED = "sutraSprint.remindAsked";
async function scheduleReminder(ja: boolean) {
  const ln = plugin("LocalNotifications");
  if (!ln) return;
  try {
    let perm = (await ln.checkPermissions()) as { display?: string };
    if (perm.display !== "granted") {
      if (localStorage.getItem(ASKED)) return;
      localStorage.setItem(ASKED, "1");
      perm = (await ln.requestPermissions()) as { display?: string };
      if (perm.display !== "granted") return;
    }
    await ln.cancel({ notifications: [{ id: REMIND_ID }] }).catch(() => {});
    await ln.schedule({
      notifications: [{
        id: REMIND_ID,
        title: ja ? "毎日のチャレンジ 🔥" : "Daily Challenge 🔥",
        body: ja ? "今日の10問が待ってるよ！れんぞく記録をのばそう。" : "Today's 10 questions are ready. Keep your streak going!",
        schedule: { on: { hour: 17, minute: 0 }, allowWhileIdle: true },
      }],
    });
  } catch {}
}

/* called once when the game opens */
export function initNativeApp(ja: boolean) {
  if (!isNativeApp()) return;
  document.documentElement.classList.add("native-app");
  wireBack();
  wireReminderTap();
  void scheduleReminder(ja);
}
