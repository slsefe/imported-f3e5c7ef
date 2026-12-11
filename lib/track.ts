// Site events, one helper the whole site uses.
//
// Every event (page_view, task_start, task_complete, export, …) is reported
// three ways: pushed onto window.__shipsiteEvents (preview and production
// alike), sent to each analytics platform the page loads (none are connected
// today; the guarded calls below come alive with the owner's tags without a
// code change) and POSTed to the site's own Worker at /api/_site/events,
// which keeps it in D1 table shipsite_events.

type EventProps = Record<string, string | number | boolean>;

declare global {
  interface Window {
    __shipsiteEvents?: { name: string; path: string; at: string }[];
    // Selling-funnel state lib/shipsite-funnel.js installs (paywall_shown with
    // moment and offer_id, cta_click, …); read by the member export ledger.
    __shipsiteFunnel?: {
      version: string;
      ref: string;
      events: { name: string; props: EventProps; at: string }[];
    };
  }
}

export function track(name: string, props?: EventProps): void {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  const at = new Date().toISOString();
  window.__shipsiteEvents = window.__shipsiteEvents ?? [];
  window.__shipsiteEvents.push({ name, path, at });
  const body = JSON.stringify({ name, path, props: props ?? {}, environment: "production" });
  // Analytics platforms the page loads (GA4 / Plausible / Clarity) are called
  // when their bootstrap exists; the owner's ids arrive as data, never here.
  const w = window as unknown as Record<string, unknown>;
  try {
    if (typeof w.gtag === "function") (w.gtag as (...args: unknown[]) => void)("event", name, props ?? {});
    if (typeof w.plausible === "function") (w.plausible as (...args: unknown[]) => void)(name, { props: props ?? {} });
    if (typeof w.clarity === "function") (w.clarity as (...args: unknown[]) => void)("event", name);
  } catch { /* an analytics failure never breaks the tool */ }
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch { /* fall through to fetch */ }
  try {
    void fetch("/api/_site/events", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true });
  } catch { /* offline: the visit still happened in __shipsiteEvents */ }
}

let pageViewSent = false;

/** page_view, with the entrance and returning flags the owner reads growth from. */
export function trackPageView(): void {
  if (typeof window === "undefined" || pageViewSent) return;
  pageViewSent = true;
  let entrance = false;
  try {
    entrance = !window.sessionStorage.getItem("shuatiya.entrance");
    if (entrance) window.sessionStorage.setItem("shuatiya.entrance", "1");
  } catch { /* storage blocked: send without flags */ }
  let returning = false;
  try {
    const today = localDateString(new Date());
    const first = window.localStorage.getItem("shuatiya.firstVisit");
    if (!first) window.localStorage.setItem("shuatiya.firstVisit", today);
    else returning = first !== today;
  } catch { /* storage blocked */ }
  track("page_view", { entrance, returning });
}

/** The visitor's local calendar day, which is what 打卡连续天数 counts in. */
export function localDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
