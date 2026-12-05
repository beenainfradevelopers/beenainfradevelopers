/**
 * POST /api/lead  (Cloudflare Pages Function)
 * Validates a lead, then delivers it to (a) email via Resend and (b) a Google Sheet
 * via a service account. Zero npm dependencies: Web Crypto + fetch only.
 * NOTE: Pages `_headers` do not apply to Function responses, so security headers are set here.
 */
const MAX_BODY = 4096;
const UPSTREAM_TIMEOUT_MS = 8000;
const LANGS = new Set(["en", "hi-Latn", "hi", "mr"]);
const INTERESTS = new Set([
  "Villa plot (land)", "Villa", "Flat", "1 BHK chawl room", "1 RK chawl room",
  "Commercial gala", "Construction services", "Other"
]);

// Best-effort per-isolate rate limit. Add a Cloudflare WAF rate-limiting rule on /api/lead for a hard limit.
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now(), win = 10 * 60 * 1000, max = 5;
  const arr = (hits.get(ip) || []).filter((t) => now - t < win);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < win)) hits.delete(k);
  return arr.length > max;
}

const HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin"
};
const reply = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...HEADERS, ...extra } });
const fail = (status, error, extra) => reply(status, { error }, extra);

const clean = (v, max) =>
  String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
// Prevent spreadsheet formula injection
const safeCell = (s) => (/^[=+\-@\t\r]/.test(s) ? "'" + s : s);

function allowedOrigin(request, env) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const list = String(env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  try {
    const o = new URL(origin);
    if (list.length) return list.includes(o.origin);
    return o.host === new URL(request.url).host; // default: same-origin only
  } catch { return false; }
}

// e.g. "website:hi | google/cpc/diwali": which language page, and which ad campaign if any.
const leadSource = (lead) => `website:${lead.lang}` + (lead.source ? ` | ${lead.source}` : "");

async function sendEmail(lead, env) {
  const { RESEND_API_KEY, LEAD_TO_EMAIL, LEAD_FROM_EMAIL } = env;
  // env.sendMail is an SMTP sender supplied by the host (see api/lead.js); otherwise Resend is used.
  if (!env.sendMail && (!RESEND_API_KEY || !LEAD_TO_EMAIL || !LEAD_FROM_EMAIL)) throw new Error("email not configured");
  const rows = [
    ["Name", lead.name], ["Phone", lead.phone], ["Email", lead.email || "-"],
    ["Interested in", lead.interest], ["Message", lead.message || "-"],
    ["Language / source", leadSource(lead)], ["Received", lead.time]
  ];
  const html = `<div style="font-family:Arial,sans-serif"><h2>New website lead</h2><table cellpadding="6" style="border-collapse:collapse">${rows
    .map(([k, v]) => `<tr><td style="font-weight:bold;border-bottom:1px solid #eee">${esc(k)}</td><td style="border-bottom:1px solid #eee">${esc(v)}</td></tr>`)
    .join("")}</table></div>`;
  const subject = `New lead: ${lead.name} - ${lead.interest}`;
  if (env.sendMail) return env.sendMail({ subject, html, replyTo: lead.email || undefined });
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: LEAD_FROM_EMAIL,
      to: LEAD_TO_EMAIL.split(",").map((s) => s.trim()),
      subject,
      html,
      reply_to: lead.email || undefined
    })
  });
  if (!r.ok) throw new Error("resend " + r.status);
}

const enc = new TextEncoder();
function b64url(input) {
  const bytes = typeof input === "string" ? enc.encode(input) : new Uint8Array(input);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function pemToDer(pem) {
  const body = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}

async function googleToken(env) {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const pem = String(env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  if (!email || !pem) throw new Error("sheets not configured");
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64url(JSON.stringify({
    iss: email, scope: "https://www.googleapis.com/auth/spreadsheets",
    aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600
  }));
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(pem), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, enc.encode(unsigned));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: unsigned + "." + b64url(sig) })
  });
  if (!r.ok) throw new Error("google token " + r.status);
  return (await r.json()).access_token;
}

async function appendSheet(lead, env) {
  const id = env.GOOGLE_SHEET_ID;
  if (!id) throw new Error("sheet id missing");
  const tab = env.GOOGLE_SHEET_TAB || "Leads";
  const token = await googleToken(env);
  const range = encodeURIComponent(`${tab}!A:G`);
  const r = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      method: "POST",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        values: [[lead.time, lead.name, lead.phone, lead.email, lead.interest, lead.message, leadSource(lead)].map((v) => safeCell(String(v)))]
      })
    }
  );
  if (!r.ok) throw new Error("sheets " + r.status);
}

export async function handle(request, env = {}) {
  if (request.method !== "POST") return fail(405, "Method not allowed.", { Allow: "POST" });
  if (!allowedOrigin(request, env)) return fail(403, "Forbidden.");
  if (!String(request.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) return fail(415, "Unsupported type.");
  if (Number(request.headers.get("content-length") || 0) > MAX_BODY) return fail(413, "Request too large.");

  // CF-Connecting-IP is set by Cloudflare's edge and cannot be spoofed by the client.
  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (rateLimited(ip)) return fail(429, "Too many requests. Please try again later or use WhatsApp.");

  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413, "Request too large.");
  let b;
  try { b = JSON.parse(raw); } catch { return fail(400, "Invalid request."); }
  if (!b || typeof b !== "object" || Array.isArray(b)) return fail(400, "Invalid request.");

  // Bot checks: honeypot filled or submitted implausibly fast -> pretend success, store nothing
  if (clean(b.website, 50) || Number(b.elapsed) < 2000) return reply(200, { ok: true });

  const lead = {
    name: clean(b.name, 80),
    phone: clean(b.phone, 20),
    email: clean(b.email, 120),
    interest: clean(b.interest, 40),
    message: clean(b.message, 500),
    lang: LANGS.has(b.lang) ? b.lang : "en",
    source: clean(b.source, 60).replace(/[^\w.\-\s\/]/g, ""),
    time: new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: false }) + " IST"
  };
  const digits = lead.phone.replace(/\D/g, "");
  if (lead.name.length < 2) return fail(400, "Please enter your name.");
  if (!/^[+\d][\d\s\-()]{6,19}$/.test(lead.phone) || digits.length < 10 || digits.length > 15) return fail(400, "Enter a valid mobile number.");
  if (lead.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)) return fail(400, "Enter a valid email.");
  if (!INTERESTS.has(lead.interest)) return fail(400, "Please choose an option.");
  if (b.consent !== true) return fail(400, "Consent is required.");

  const results = await Promise.allSettled([sendEmail(lead, env), appendSheet(lead, env)]);
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(["email", "sheet"][i] + " delivery failed:", r.reason && r.reason.message);
  });

  if (results.every((r) => r.status === "rejected")) return fail(502, "We could not save your request. Please use WhatsApp instead.");
  return reply(200, { ok: true });
}

export const onRequest = ({ request, env }) => handle(request, env);
