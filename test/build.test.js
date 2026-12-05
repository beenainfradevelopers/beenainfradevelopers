import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkDeveloper, checkLocaleParity, LANGS } from "../lib/checks.mjs";

// Runs against out/ (`npm test` builds first).
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), "utf8");
const site = JSON.parse(read("scripts/site.config.json"));
const locales = Object.fromEntries(LANGS.map((l) => [l.code, JSON.parse(read(`locales/${l.code === "hi-Latn" ? "hinglish" : l.code}.json`))]));
const base = site.siteUrl.replace(/\/$/, "");
const page = (l) => read(`out${l.path}index.html`);

test("every locale has exactly the same keys, none empty", () => checkLocaleParity(locales));
test("a missing translation fails the build", () => {
  const broken = structuredClone(locales);
  delete broken.mr.faq1_q;
  assert.throws(() => checkLocaleParity(broken), /mr/);
});
test("developer link must be https and have a name", () => {
  assert.throws(() => checkDeveloper({ developerName: "X", developerUrl: "javascript:alert(1)" }), /https/);
  assert.throws(() => checkDeveloper({ developerName: "", developerUrl: "https://example.com" }), /developerName/);
});

for (const l of LANGS) {
  test(`${l.code}: lang, canonical, hreflang`, () => {
    const html = page(l);
    assert.ok(html.includes(`<html lang="${l.code}">`));
    assert.ok(html.includes(`<link rel="canonical" href="${base}${l.path}"`));
    for (const a of [...LANGS.map((x) => x.code), "x-default"]) assert.match(html, new RegExp(`hreflang="${a}"`, "i"));
  });
  test(`${l.code}: WhatsApp and call links target the owner`, () => {
    const links = [...page(l).matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(links.length >= 4);
    for (const u of links) {
      assert.ok(u.startsWith(`https://wa.me/${site.phoneDigits}?text=`), u);
      assert.equal(decodeURIComponent(u.split("text=")[1].replace(/&#x27;/g, "'")), locales[l.code].wa_message);
    }
    assert.ok(page(l).includes(`href="tel:+${site.phoneDigits}"`));
  });
  test(`${l.code}: nothing the CSP would block`, () => {
    const html = page(l);
    assert.doesNotMatch(html, /<[a-z][^>]*\sstyle=/i);
    assert.doesNotMatch(html, /<[a-z][^>]*\son[a-z]+=/i);
    assert.doesNotMatch(html, /<style[\s>]/i);
    assert.equal([...html.matchAll(/<script(?![^>]*(src=|type="application\/ld\+json"))[^>]*>/g)].length, 0);
  });
  test(`${l.code}: form option values stay English`, () => {
    for (const v of ["Villa plot (land)", "Villa", "Flat", "1 BHK chawl room", "1 RK chawl room", "Commercial gala", "Construction services", "Other"])
      assert.ok(page(l).includes(`<option value="${v}">`), v);
  });
  test(`${l.code}: JSON-LD parses and holds no sample data`, () => {
    const raw = page(l).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1];
    assert.deepEqual(JSON.parse(raw)["@graph"].map((n) => n["@type"]), ["RealEstateAgent", "FAQPage", "VideoObject", "VideoObject"]);
    assert.ok(!raw.includes(site.sampleData.rera) && !raw.includes("lakh"));
  });
  test(`${l.code}: one h1 and every local asset exists`, () => {
    const html = page(l);
    assert.equal((html.match(/<h1[ >]/g) || []).length, 1);
    const refs = [...html.matchAll(/(?:src|href|poster)="(\/(?:assets|_next)\/[^"?]+)/g)].map((m) => m[1]);
    assert.ok(refs.length > 8);
    for (const r of refs) assert.ok(existsSync(join(ROOT, "out", r)), r);
    for (const f of ["beena-showcase.mp4", "beena-flats.mp4"]) assert.ok(html.includes(f), f);
  });
  test(`${l.code}: sample figures never reach visitors`, () => {
    if (!site.sampleData.isSample) return;
    for (const v of [site.sampleData.rera, site.sampleData.address, ...Object.values(site.sampleData.prices)])
      assert.ok(!page(l).includes(v), v);
  });
}

test("sitemap and robots", () => {
  for (const l of LANGS) assert.ok(read("out/sitemap.xml").includes(`<loc>${base}${l.path}</loc>`));
  assert.match(read("out/robots.txt"), /Disallow: \/api\//);
});
