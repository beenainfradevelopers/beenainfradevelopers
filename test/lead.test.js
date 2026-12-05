import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "../functions/api/lead.js";

const good = () => ({ name: "Asha Patil", phone: "+91 98765 43210", email: "", interest: "Villa", message: "", consent: true, website: "", elapsed: 5000 });
function call({ method = "POST", headers = {}, body, ip = "1.1.1.1", env = {}, raw } = {}) {
  const init = { method, headers: { origin: "https://site.test", "content-type": "application/json", "cf-connecting-ip": ip, ...headers } };
  if (method !== "GET") init.body = raw ?? JSON.stringify(body);
  return handle(new Request("https://site.test/api/lead", init), env);
}
const status = async (p) => (await p).status;

test("rejects non-POST", async () => assert.equal(await status(call({ method: "GET" })), 405));
test("rejects foreign origin", async () => assert.equal(await status(call({ headers: { origin: "https://evil.test" }, body: good() })), 403));
test("rejects missing origin", async () => assert.equal(await status(call({ headers: { origin: "" }, body: good() })), 403));
test("ALLOWED_ORIGINS overrides same-origin", async () =>
  assert.equal(await status(call({ ip: "9.9.9.1", env: { ALLOWED_ORIGINS: "https://www.beena.in" }, body: good() })), 403));
test("rejects wrong content type", async () => assert.equal(await status(call({ headers: { "content-type": "text/plain" }, body: good() })), 415));
test("rejects oversize payload", async () => assert.equal(await status(call({ body: { ...good(), message: "x".repeat(9000) } })), 413));
test("rejects malformed JSON", async () => assert.equal(await status(call({ ip: "2.2.2.1", raw: "{nope" })), 400));
test("rejects bad phone", async () => assert.equal(await status(call({ ip: "2.2.2.2", body: { ...good(), phone: "123" } })), 400));
test("rejects bad email", async () => assert.equal(await status(call({ ip: "2.2.2.3", body: { ...good(), email: "nope" } })), 400));
test("rejects unknown interest", async () => assert.equal(await status(call({ ip: "2.2.2.4", body: { ...good(), interest: "<script>" } })), 400));
test("requires consent", async () => assert.equal(await status(call({ ip: "2.2.2.5", body: { ...good(), consent: false } })), 400));
test("security headers on responses", async () => {
  const r = await call({ ip: "2.2.2.6", body: { ...good(), consent: false } });
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
});

test("honeypot gets silent 200 and no delivery", async () => {
  let called = false; const f = globalThis.fetch; globalThis.fetch = () => { called = true; return Promise.reject(new Error("x")); };
  const r = await call({ ip: "3.3.3.3", body: { ...good(), website: "http://spam" } });
  globalThis.fetch = f;
  assert.equal(r.status, 200); assert.equal(called, false);
});
test("too-fast submit gets silent 200", async () => assert.equal(await status(call({ ip: "3.3.3.4", body: { ...good(), elapsed: 100 } })), 200));

test("502 when both channels unconfigured, no detail leaked", async () => {
  const r = await call({ ip: "4.4.4.4", body: good() });
  assert.equal(r.status, 502);
  assert.doesNotMatch(await r.text(), /RESEND|GOOGLE|configured/i);
});

test("email channel: 200, HTML escaped", async () => {
  const sent = []; const f = globalThis.fetch;
  globalThis.fetch = async (_u, o) => { sent.push(JSON.parse(o.body)); return { ok: true }; };
  const env = { RESEND_API_KEY: "k", LEAD_TO_EMAIL: "o@x.test", LEAD_FROM_EMAIL: "l@x.test" };
  const r = await call({ ip: "5.5.5.5", env, body: { ...good(), name: "<b>Eve</b>" } });
  globalThis.fetch = f;
  assert.equal(r.status, 200);
  assert.match(sent[0].html, /&lt;b&gt;Eve/);
  assert.doesNotMatch(sent[0].html, /<b>Eve/);
});

test("sheet channel: real RS256 JWT is signed and formula cells are neutralised", async () => {
  const kp = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
  const der = Buffer.from(await crypto.subtle.exportKey("pkcs8", kp.privateKey)).toString("base64");
  const pem = `-----BEGIN PRIVATE KEY-----\n${der.match(/.{1,64}/g).join("\n")}\n-----END PRIVATE KEY-----\n`;
  const env = { GOOGLE_SERVICE_ACCOUNT_EMAIL: "svc@p.iam.gserviceaccount.com", GOOGLE_PRIVATE_KEY: pem.replace(/\n/g, "\\n"), GOOGLE_SHEET_ID: "sheet1" };
  const calls = []; const f = globalThis.fetch;
  globalThis.fetch = async (u, o) => {
    calls.push({ u: String(u), o });
    return String(u).includes("oauth2") ? { ok: true, json: async () => ({ access_token: "tok" }) } : { ok: true };
  };
  const r = await call({ ip: "5.5.5.6", env, body: { ...good(), name: "=HYPERLINK(1)", lang: "hi", source: "google/cpc/<b>diwali" } });
  globalThis.fetch = f;
  assert.equal(r.status, 200);
  const assertion = new URLSearchParams(calls[0].o.body.toString()).get("assertion");
  const [h, p, s] = assertion.split(".");
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", kp.publicKey, Buffer.from(s, "base64url"), new TextEncoder().encode(h + "." + p));
  assert.ok(ok, "JWT signature verifies");
  const row = JSON.parse(calls[1].o.body).values[0];
  assert.equal(row[1], "'=HYPERLINK(1)");
  assert.equal(row[6], "website:hi | google/cpc/bdiwali", "language and sanitised campaign recorded");
  assert.equal(calls[1].o.headers.Authorization, "Bearer tok");
});

test("unknown language falls back to en", async () => {
  const sent = []; const f = globalThis.fetch;
  globalThis.fetch = async (_u, o) => { sent.push(JSON.parse(o.body)); return { ok: true }; };
  const env = { RESEND_API_KEY: "k", LEAD_TO_EMAIL: "o@x.test", LEAD_FROM_EMAIL: "l@x.test" };
  await call({ ip: "5.5.5.7", env, body: { ...good(), lang: "xx" } });
  globalThis.fetch = f;
  assert.match(sent[0].html, /website:en/);
});

test("rate limits the 6th request from one IP", async () => {
  let last; for (let i = 0; i < 6; i++) last = await call({ ip: "6.6.6.6", body: { ...good(), phone: "1" } });
  assert.equal(last.status, 429);
});
