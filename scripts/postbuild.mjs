/**
 * After `next build` (static export into out/):
 *  1. moves Next's inline scripts into files, so the CSP can stay `script-src 'self'`;
 *  2. writes sitemap.xml, robots.txt and the 404 page.
 */
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LANGS } from "../lib/checks.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "out");
const site = JSON.parse(readFileSync(join(ROOT, "scripts/site.config.json"), "utf8"));
const base = site.siteUrl.replace(/\/$/, "");

// Our own 404 replaces Next's, which relies on inline styles.
copyFileSync(join(ROOT, "scripts/404.html"), join(OUT, "404.html"));
mkdirSync(join(OUT, "_next/inline"), { recursive: true });

for (const f of readdirSync(OUT, { recursive: true }).filter((p) => p.endsWith(".html"))) {
  const file = join(OUT, f);
  const html = readFileSync(file, "utf8").replace(/<script((?:\s[^>]*)?)>([\s\S]*?)<\/script>/g, (all, attrs, body) => {
    if (/\ssrc=|application\/ld\+json/.test(attrs) || !body) return all;
    const name = createHash("sha256").update(body).digest("hex").slice(0, 16) + ".js";
    writeFileSync(join(OUT, "_next/inline", name), body);
    return `<script${attrs} src="/_next/inline/${name}"></script>`;
  });
  writeFileSync(file, html);
}

// "optional" keeps a late web font from moving the page after it has been drawn.
for (const f of readdirSync(OUT, { recursive: true }).filter((p) => p.endsWith(".css"))) {
  const file = join(OUT, f);
  writeFileSync(file, readFileSync(file, "utf8").replace(/font-display:\s*swap/g, "font-display:optional"));
}

const today = new Date().toISOString().slice(0, 10);
const alternates = [...LANGS.map((l) => [l.code, l.path]), ["x-default", "/"]]
  .map(([c, p]) => `    <xhtml:link rel="alternate" hreflang="${c}" href="${base}${p}"/>\n`).join("");
writeFileSync(join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
  LANGS.map((l) => `  <url>\n    <loc>${base}${l.path}</loc>\n    <lastmod>${today}</lastmod>\n${alternates}  </url>\n`).join("") + `</urlset>\n`);
writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`);
console.log("postbuild: inline scripts externalised; sitemap, robots and 404 written");
