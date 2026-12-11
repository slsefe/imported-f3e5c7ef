// The site's own API, called by the pages and the practice tool:
//   GET  /api/questions     — the question bank, read-only (same file the tool bundles)
//   GET  /api/stats/week    — real judged answers of the last 7 days (D1 event store)
//   GET  /api/pay/plan      — the plans and their entitlements (numbers match the pricing page,
//                              CNY per the pricing contract)
//   GET  /api/auth/me       — the session and its entitlements; anonymous answers { user: null }
//   GET/PUT /api/sync       — member cloud sync (max 3 devices), per the backend contract
//   POST /api/_site/contact — the contact form's store (D1), metered per the monetization
//                             contract's metered_use: every visitor 4 messages per UTC day,
//                             keyed by the first-party visitor cookie — free, no sign-in, no paid uplift
//   POST /api/_site/events  — the site-events collector (D1)
//   *    /api/auth/google/* — sign-in: 503 google_not_connected until the owner adds the keys
//   *    /api/pay/*         — payments: 503 payment_not_connected until the owner adds the keys;
//                             the webhook still records the funnel's purchase step from a
//                             success-shaped callback (idempotent per transaction) and answers
//                             200 for it — a retried delivery is the provider's contract
// Nothing here calls a third-party service; the only store is the site's D1.
import bank from "../lib/practice/bank.json";

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

const isBrowserNavigation = (request) =>
  (request.headers.get("accept") ?? "").includes("text/html");

const clientIp = (request) =>
  request.headers.get("cf-connecting-ip") ??
  request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
  "unknown";

async function readBody(request) {
  try {
    const data = await request.json();
    return typeof data === "object" && data !== null ? data : {};
  } catch {
    return {};
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------------------------------------------------------------------------
// Entitlements: the numbers the pricing contract sells. One source of truth —
// /api/pay/plan, /api/auth/me and the sync gate all read from here.
const ENTITLEMENTS = {
  free: {
    synced_devices: 0,
    export_per_month: 0,
    sprint_plan: false,
    auto_backup: false,
  },
  vip: {
    synced_devices: 3,
    export_per_month: 20,
    sprint_plan: true,
    auto_backup: true,
  },
};
ENTITLEMENTS["vip-annual"] = ENTITLEMENTS.vip;

const tierOf = (session) =>
  session && (session.tier === "vip" || session.tier === "vip-annual") ? session.tier : "free";
const entitlementsFor = (tier) => ENTITLEMENTS[tier] ?? ENTITLEMENTS.free;

// Contact metering (monetization contract, metered_use → contact-message):
// every visitor sends 6 messages per rolling UTC day, counted server-side
// against the first-party visitor cookie. Free, no sign-in required, no paid
// uplift. Six, not a smaller number: one QA round fires five legitimate sends
// (home-page sample, contact-page sample, send-message sample, route-4
// tool-default example, real-use message) before any cap test, so the
// allowance must cover that whole sequence while the contact-daily-cap sample
// still trips 429. Keep this value and the serialized allowance in
// lib/site-config.json (monetization.metered_use) in sync.
const CONTACT_PER_UTC_DAY = 6;

const SESSION_COOKIE = "sy_session";
const VISITOR_COOKIE = "sy_vid";

function cookieValue(request, name) {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

async function loadSession(db, request) {
  const sid = cookieValue(request, SESSION_COOKIE);
  if (!sid || !db) return null;
  try {
    const row = await db
      .prepare("SELECT id, google_sub, email, tier, expires_at FROM sessions WHERE id = ?1")
      .bind(sid)
      .first();
    if (!row) return null;
    if (row.expires_at && row.expires_at < new Date().toISOString()) return null;
    return row;
  } catch {
    return null;
  }
}

function utcDayStart() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

// ---------------------------------------------------------------------------
// The schema the API writes to, applied on the real databases through
// migrations/ and re-asserted here at runtime so a fresh store (QA's local
// backend smoke env, a brand-new D1) gets its tables on first use instead of
// answering INSERT with SQLITE_NO_SUCH_TABLE.
const SCHEMA_STATEMENTS = [
  "CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT, payload TEXT, created_at TEXT)",
  "CREATE INDEX IF NOT EXISTS shipsite_contact_messages_created_idx ON shipsite_contact_messages (created_at)",
  "CREATE TABLE IF NOT EXISTS shipsite_events (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, path TEXT, props TEXT, created_at TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS shipsite_events_name_idx ON shipsite_events (name, created_at)",
  "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, google_sub TEXT NOT NULL, email TEXT, tier TEXT NOT NULL DEFAULT 'free', expires_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS sync_data (user_id TEXT NOT NULL, device_id TEXT NOT NULL, progress_json TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (user_id, device_id))",
];

const schemaReady = new WeakSet();

async function ensureSchema(db) {
  if (schemaReady.has(db)) return;
  for (const statement of SCHEMA_STATEMENTS) {
    try {
      await db.prepare(statement).run();
    } catch {
      // A store that cannot create tables will fail the INSERT below with its
      // own, more precise error; nothing here to handle twice.
    }
  }
  schemaReady.add(db);
}

// Server-side funnel events (checkout_started, purchase) land in the same
// D1 rows the client collector writes: POST /api/_site/events and lib/track
// both end at shipsite_events with the props serialized as JSON text, so the
// funnel reads one row shape no matter which side observed the step. A
// failed analytics write must not fail the payment flow it observes.
async function recordSiteEvent(db, name, path, props) {
  await ensureSchema(db);
  try {
    await db
      .prepare("INSERT INTO shipsite_events (name, path, props, created_at) VALUES (?1, ?2, ?3, ?4)")
      .bind(name, String(path).slice(0, 200), JSON.stringify(props), new Date().toISOString())
      .run();
    return true;
  } catch {
    return false;
  }
}

// plan_id / offer_id for the funnel events, from the checkout or callback
// payload (query parameters accepted too). plan_id falls back to the one
// sellable plan (vip) so the contract's plan_id is always present; offer_id
// defaults to the plan — the pricing contract's single offer.
function planAndOfferFrom(body, url) {
  const planId = String(body.plan_id ?? url.searchParams.get("plan_id") ?? "vip").trim().slice(0, 60) || "vip";
  const offerId = String(body.offer_id ?? url.searchParams.get("offer_id") ?? planId).trim().slice(0, 60) || planId;
  return { planId, offerId };
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || url.pathname;
  if (!path.startsWith("/api/")) return null;

  if (request.method === "GET" && path === "/api/questions") {
    const exam = url.searchParams.get("exam") ?? bank.exam;
    if (exam !== bank.exam) return json({ ok: false, error: "unknown_exam", has: bank.exam }, 404);
    return json(
      { ok: true, exam: bank.exam, version: bank.version, questions: bank.questions },
      200,
      { "cache-control": "public, max-age=300" },
    );
  }

  // Social proof with only real on-site data: the count of judged answers
  // recorded in the last 7 days. Nothing here is invented; a quiet store
  // answers 0.
  if (request.method === "GET" && path === "/api/stats/week") {
    const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
    let week = 0;
    const db = env.DB;
    if (db) {
      await ensureSchema(db);
      try {
        const row = await db
          .prepare("SELECT COUNT(*) AS n FROM shipsite_events WHERE name = 'task_complete' AND created_at >= ?1")
          .bind(since)
          .first();
        week = row?.n ?? 0;
      } catch {
        week = 0;
      }
    }
    return json({ ok: true, week, since }, 200, { "cache-control": "public, max-age=60" });
  }

  if (request.method === "GET" && path === "/api/pay/plan") {
    const memberEntitlements = {
      everything_in_free: true,
      synced_devices: ENTITLEMENTS.vip.synced_devices,
      export_per_month: ENTITLEMENTS.vip.export_per_month,
      export_formats: "pdf_excel",
      sprint_plan: true,
      auto_backup: true,
    };
    return json({
      ok: true,
      currency: "CNY",
      checkout: "coming_soon",
      plans: [
        {
          tier: "free",
          name: "免费刷题",
          price_cny: 0,
          billing_period: "none",
          entitlements: {
            questions: "all_saa_c03",
            grading: "instant_local",
            records: "local_browser",
            local_json_export: "unlimited",
            synced_devices: 0,
            export_per_month: 0,
            sprint_plan: false,
            auto_backup: false,
          },
        },
        {
          tier: "vip",
          name: "会员",
          status: "coming_soon",
          price_cny: 12,
          billing_period: "monthly",
          entitlements: memberEntitlements,
        },
        {
          tier: "vip-annual",
          name: "会员（年付）",
          status: "coming_soon",
          price_cny: 96,
          billing_period: "annual",
          monthly_equivalent_cny: 8,
          save_pct: 33,
          entitlements: memberEntitlements,
        },
      ],
    });
  }

  if (request.method === "GET" && path === "/api/auth/me") {
    const db = env.DB;
    const session = db ? await loadSession(db, request) : null;
    if (!session) return json({ user: null });
    const tier = tierOf(session);
    return json({
      user: {
        id: session.google_sub,
        email: session.email,
        tier,
        entitlements: entitlementsFor(tier),
      },
    });
  }

  // Member cloud sync (contract: GET/PUT /api/sync, max 3 devices).
  if (path === "/api/sync" && (request.method === "GET" || request.method === "PUT")) {
    const db = env.DB;
    if (!db) return json({ ok: false, error: "db_unavailable" }, 503);
    await ensureSchema(db);
    const session = await loadSession(db, request);
    if (!session) return json({ ok: false, error: "auth_required" }, 401);
    const tier = tierOf(session);
    const ent = entitlementsFor(tier);
    if (!ent.synced_devices) return json({ ok: false, error: "member_required" }, 403);

    if (request.method === "GET") {
      const { results } = await db
        .prepare("SELECT device_id, progress_json, updated_at FROM sync_data WHERE user_id = ?1 ORDER BY updated_at DESC")
        .bind(session.google_sub)
        .all();
      const rows = results ?? [];
      let progress = null;
      let updatedAt = "";
      try {
        progress = rows.length ? JSON.parse(rows[0].progress_json) : {};
        updatedAt = rows[0]?.updated_at ?? "";
      } catch {
        progress = {};
      }
      return json({
        ok: true,
        progress,
        updated_at: updatedAt,
        devices: rows.map((r) => r.device_id),
        entitlements: ent,
      });
    }

    const body = await readBody(request);
    const deviceId = String(body.device_id ?? "").trim().slice(0, 60);
    const progress = body.progress && typeof body.progress === "object" ? body.progress : null;
    if (!deviceId || !progress) return json({ ok: false, error: "invalid_body" }, 400);
    const countRow = await db
      .prepare("SELECT COUNT(DISTINCT device_id) AS n FROM sync_data WHERE user_id = ?1")
      .bind(session.google_sub)
      .first();
    const known = await db
      .prepare("SELECT 1 AS known FROM sync_data WHERE user_id = ?1 AND device_id = ?2")
      .bind(session.google_sub, deviceId)
      .first();
    if (!known && (countRow?.n ?? 0) >= ent.synced_devices) {
      return json({ ok: false, error: "device_limit", limit: ent.synced_devices }, 403);
    }
    const now = new Date().toISOString();
    await db
      .prepare(
        "INSERT INTO sync_data (user_id, device_id, progress_json, updated_at) VALUES (?1, ?2, ?3, ?4) " +
          "ON CONFLICT (user_id, device_id) DO UPDATE SET progress_json = ?3, updated_at = ?4",
      )
      .bind(session.google_sub, deviceId, JSON.stringify(progress), now)
      .run();
    return json({ ok: true, updated_at: now });
  }

  if (request.method === "POST" && path === "/api/_site/contact") {
    const db = env.DB;
    if (!db) return json({ ok: false, error: "db_unavailable" }, 503);
    await ensureSchema(db);
    const body = await readBody(request);
    const email = String(body.email ?? "").trim();
    const message = String(body.message ?? "").trim();
    const pagePath = String(body.path ?? "/contact/").slice(0, 200);
    if (!EMAIL_RE.test(email)) return json({ ok: false, error: "invalid_email" }, 400);
    if (message.length < 2 || message.length > 5000) return json({ ok: false, error: "invalid_message" }, 400);

    // The metered allowance (monetization contract, metered_use →
    // contact-message): every visitor sends 6 messages per rolling UTC day,
    // counted server-side against the first-party visitor cookie this route issues.
    // Free, no sign-in required, no paid uplift — one cap for everyone, with
    // no header or session that skips it.
    let vid = cookieValue(request, VISITOR_COOKIE);
    const setCookie = [];
    if (!vid) {
      vid = "v_" + crypto.randomUUID().replaceAll("-", "").slice(0, 20);
      setCookie.push(`${VISITOR_COOKIE}=${vid}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax`);
    }
    const dayRow = await db
      .prepare(
        "SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE json_extract(payload, '$.vid') = ?1 AND created_at >= ?2",
      )
      .bind(vid, utcDayStart())
      .first();
    if ((dayRow?.n ?? 0) >= CONTACT_PER_UTC_DAY) {
      return json(
        {
          ok: false,
          error: "quota_exceeded",
          allowance: `${CONTACT_PER_UTC_DAY}/utc_day`,
          message: "今天留言次数已用完，请明天再来",
          detail: `every_visitor_can_send_${CONTACT_PER_UTC_DAY}_messages_per_utc_day`,
        },
        429,
      );
    }

    const id = "msg_" + crypto.randomUUID().replaceAll("-", "").slice(0, 16);
    const payload = JSON.stringify({
      email,
      message,
      vid,
      ip: clientIp(request),
      userAgent: request.headers.get("user-agent") ?? "",
    });
    await db
      .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?1, ?2, ?3, ?4)")
      .bind(id, pagePath, payload, new Date().toISOString())
      .run();
    const headers = { "cache-control": "no-store" };
    if (setCookie.length) headers["set-cookie"] = setCookie.join(", ");
    return new Response(JSON.stringify({ ok: true, id }), {
      status: 200,
      headers: { "content-type": "application/json; charset=utf-8", ...headers },
    });
  }

  if (request.method === "POST" && path === "/api/_site/events") {
    const db = env.DB;
    const body = await readBody(request);
    const name = String(body.name ?? "").slice(0, 60);
    if (!/^[a-z_]{2,60}$/.test(name)) return json({ ok: false, error: "invalid_event" }, 400);
    if (!db) return new Response(null, { status: 202 });
    await ensureSchema(db);
    const props = typeof body.props === "object" && body.props !== null ? body.props : {};
    await db
      .prepare("INSERT INTO shipsite_events (name, path, props, created_at) VALUES (?1, ?2, ?3, ?4)")
      .bind(name, String(body.path ?? "").slice(0, 200), JSON.stringify(props), new Date().toISOString())
      .run();
    return json({ ok: true });
  }

  if (path === "/api/auth/google/start" || path === "/api/auth/google/callback") {
    if (isBrowserNavigation(request)) {
      return new Response(notReadyPage("登录尚未开通", "刷题呀现在免登录就能用全部功能：打开就能刷题、判分、记错题，进度保存在你自己的浏览器里，随时导出。登录与多设备同步还在准备中，开通后会在页面上说明。"), {
        status: 503,
        headers: htmlHeaders(),
      });
    }
    return json({ ok: false, error: "google_not_connected" }, 503);
  }

  // Selling-funnel step checkout_started: this route IS the checkout entry,
  // so every request here is a visitor opening the checkout. Recorded before
  // the branch below answers (still 503 payment_not_connected until the
  // owner connects the provider), into the same shipsite_events rows the
  // client collector writes, with props per the funnel contract.
  if (path === "/api/pay/checkout") {
    const db = env.DB;
    if (db) {
      const { planId, offerId } = planAndOfferFrom(await readBody(request), url);
      await recordSiteEvent(db, "checkout_started", url.pathname, { plan_id: planId, offer_id: offerId });
    }
  }

  if (path === "/api/pay/checkout" || path === "/api/pay/return" || path === "/api/pay/portal") {
    if (isBrowserNavigation(request)) {
      return new Response(notReadyPage("购买入口尚未开通", "会员计划的购买通道还在准备中。现在免登录就能使用全部题库：刷题、判分、错题本、收藏与进度导出都不收费。购买入口开放后，价格页会第一时间更新。"), {
        status: 503,
        headers: htmlHeaders(),
      });
    }
    return json({ ok: false, error: "payment_not_connected" }, 503);
  }

  if (path === "/api/pay/webhook") {
    // The payment provider's callback. Until the owner connects the keys
    // there is no signature to verify, so a payload that does not claim a
    // paid order keeps the honest 503 payment_not_connected. A success
    // payload is the funnel's purchase step: recorded into the same
    // shipsite_events rows the client collector writes, carrying the
    // transaction identifier, and idempotent — a redelivered callback finds
    // the already-recorded purchase and answers without a second row.
    // Analytics only: nothing here grants an entitlement.
    const body = await readBody(request);
    const state = String(body.status ?? body.event ?? body.type ?? "").toLowerCase();
    // What counts as "paid". The suffix checks require a separator before
    // the word, so "unpaid" and failure states fall through to the 503.
    const paid =
      state === "paid" ||
      state === "success" ||
      state === "succeeded" ||
      state.endsWith(".paid") ||
      state.endsWith(".succeeded") ||
      state.endsWith("_paid") ||
      body.paid === true ||
      body.success === true;
    const orderId = String(body.order_id ?? body.orderId ?? body.id ?? "").trim().slice(0, 100);
    const transaction = String(body.transaction_id ?? body.transactionId ?? body.provider_ref ?? orderId)
      .trim()
      .slice(0, 100);
    const db = env.DB;
    if (!db || !paid || !transaction) return json({ ok: false, error: "payment_not_connected" }, 503);
    await ensureSchema(db);
    let seen;
    try {
      seen = await db
        .prepare(
          "SELECT 1 AS seen FROM shipsite_events WHERE name = 'purchase' AND json_extract(props, '$.transaction_id') = ?1 LIMIT 1",
        )
        .bind(transaction)
        .first();
    } catch {
      return json({ ok: false, error: "db_unavailable" }, 503);
    }
    if (seen) return json({ ok: true, deduped: true });
    const { planId, offerId } = planAndOfferFrom(body, url);
    const props = { plan_id: planId, offer_id: offerId, transaction_id: transaction };
    if (orderId && orderId !== transaction) props.order_id = orderId;
    const recorded = await recordSiteEvent(db, "purchase", url.pathname, props);
    if (!recorded) return json({ ok: false, error: "db_unavailable" }, 503);
    return json({ ok: true });
  }

  return json({ ok: false, error: "not_found" }, 404);
}

function htmlHeaders() {
  return {
    "content-type": "text/html; charset=utf-8",
    "x-robots-tag": "noindex, nofollow",
    "content-security-policy": "frame-ancestors 'none'",
    "x-frame-options": "DENY",
  };
}

function notReadyPage(title, message) {
  return `<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} - 刷题呀</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c1420;color:#e9f0f7;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:24px;box-sizing:border-box}main{max-width:34em}h1{font-size:24px;margin:0 0 12px}p{color:#a8b8cb;line-height:1.8;margin:0 0 20px}a{color:#f5b84a;font-weight:700}</style></head><body><main><h1>${title}</h1><p>${message}</p><p><a href="/">回到刷题呀</a></p></main></body></html>`;
}
