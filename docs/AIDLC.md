# Beena Infra & Developers website: AI-DLC record

Three phases: Inception (what and why), Construction (build and verify), Operations (run and improve). Status marks: [x] done, [ ] open.

---

## 1. Inception

### Intent
A lead-generation website for Beena Infra & Developers, Boisar. A visitor leaves their details; the lead reaches the owner by email and in a Google Sheet; further talk happens on WhatsApp.

### Business context
- Sells from own land: villa plots, villas, flats, 1 RK / 1 BHK chawl rooms, commercial galas.
- Also constructs villas, flats, buildings and rooms end to end, including electrical work.
- Assets supplied: a 68 s portrait walkthrough video of finished chawl rooms; Instagram @beenainfradevelopers (public page exposes no contact details).

### Requirements
| ID | Requirement | Status |
|---|---|---|
| R1 | Logo and tagline ("Land. Homes. Built on trust.") | [x] |
| R2 | Showcase the supplied video and real site photos | [x] |
| R3 | Lead form: name, mobile, optional email, interest, consent | [x] |
| R4 | Every lead goes to email AND a Google Sheet | [x] built, [ ] needs credentials |
| R5 | WhatsApp button opens the owner's number with a pre-filled message | [x] built, [ ] needs real number |
| R6 | Professional, secure: strict CSP, security headers, validated API, no third-party trackers | [x] |
| R7 | Deploy on a low-cost host (changed from Vercel: Pro is about Rs 20,000/yr for commercial use) -> Cloudflare Pages, free plan | [x] ported and verified locally, [ ] needs owner's account |
| R8 | Look like a real developer's site, not a template | [x] redesigned (see Construction) |
| R9 | Language choice: English, Hindi, Marathi; all content changes | [x] three static pages `/`, `/hi/`, `/mr/`; [ ] native-speaker review of hi/mr copy |
| R10 | Full SEO | [x] per-language title/description/canonical/hreflang, OG + Twitter, JSON-LD (business + FAQ), sitemap with alternates, robots, 1200x630 share image; [ ] Search Console + Google Business Profile after domain |
| R11 | Brand gradient suitable for ads and front-end | [x] gold/petrol gradients in site and share image |
| R12 | Ad attribution | [x] utm tags + page language stored in the lead's Source column |
| R14 | Flat-project video on the site, and a watermark on all photos and videos | [x] flat video added as a second phone with caption in all 3 languages, VideoObject data; [x] photos watermarked; [ ] video watermark: script ready, needs ffmpeg (see Iteration 3) |
| R13 | Number appears on every WhatsApp/call touchpoint, chat opens on owner's account | [x] +91 73859 22177, verified by tests on all three pages |

### User stories
- As a **buyer**, I see what is on offer and leave my number in under a minute, on a phone.
- As a **buyer**, I tap WhatsApp and reach the owner with context already typed.
- As the **owner**, each enquiry arrives in my inbox and a sheet I can filter and follow up from.
- As the **owner**, I can change the number, video or copy without touching the form or API code.

### Out of scope (this release)
Online payments, user accounts, property listings database, CMS, analytics or ad pixels.

### Open questions (owner to answer)
1. WhatsApp number and displayed phone (set to 917385922177 in `public/assets/js/config.js`).
2. Real domain, plus email address(es) to receive leads.
3. Office or site address and RERA registration number, if any. Real-estate sites normally show it and buyers look for it. Not added because none was supplied.
4. Photos or video of plots, villas, flats and galas. Current imagery covers chawl rooms only.
5. Pricing or "starting from" figures to display. None invented.

### Risks
- Video is 474x850: sharp only at phone-frame size, so it is not used full-bleed.
- Leads are personal data (India DPDP Act): privacy page is a template and needs legal review.
- In-memory rate limit is per serverless instance, so it is best-effort.

---

## 2. Construction

### Design decisions
- Concept: a surveyor's site-plan sheet. Petrol-dark hero with a faint plot grid, marigold reserved for actions, offerings as ruled rows instead of generic cards, real site photos, portrait video in a phone frame.
- Type: Bricolage Grotesque (headings) and Instrument Sans (body), **self-hosted** so the CSP stays `font-src 'self'`.
- First attempt used a navy-and-gold card template with a stretched landscape video treatment. It was replaced after review.

### Architecture
Static HTML/CSS/JS (no build) in `public/` + one Cloudflare Pages Function `functions/api/lead.js` (zero dependencies, Web Crypto). Headers live in `public/_headers`; the function sets its own because `_headers` does not cover Function responses. Only `public/` is published, so docs, config and source are never served.

Decision record: Vercel Hobby forbids commercial use and Pro costs about Rs 20,000/yr. Cloudflare Pages free plan allows commercial use with unlimited bandwidth. Migration kept all behaviour and added tests.

### Security controls (verified in code)
- CSP: `default-src 'none'`, scripts/styles/media/fonts from self only, `frame-ancestors 'none'`, `form-action 'self'`.
- HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy, COOP/CORP.
- API: POST only, same-origin check, JSON type, 4 KB cap, allow-listed fields, honeypot, minimum fill time, per-IP rate limit, escaped email HTML, spreadsheet formula-injection guard, no-store caching.

### Verification log
| Check | Result |
|---|---|
| `node --check` on API and client JS | pass |
| API with bad input / bad origin / bot payload | 400 / 403 / silent 200, as intended |
| API with valid input, nothing configured | 502 with safe message (both channels failed) |
| Desktop screenshot (1360 px) | pass after fixing stretched images |
| Phone screenshot (500 px) | pass |
| `npm test`: 18 API tests (incl. Google JWT signature verified with a generated RSA key; method, origin, content type, size, validation, consent, honeypot, timing, 502 without leaking config, email escaping, rate limit) | pass |
| Live email + Sheet delivery | [ ] not run: no credentials yet |
| Real-device video playback, form submit on Cloudflare Pages | [ ] after deploy |

### Review pass (2026-11-24)
| Finding | Fix |
|---|---|
| Inline `style=` attributes violate `style-src 'self'`; browsers would drop them and collapse section spacing | Replaced with `.flush-top` / `.sec-cta` classes; grep confirms zero inline styles |
| Stray 8.8 MB duplicate video in `assets/` | Deleted (byte-identical to `assets/video/beena-showcase.mp4`) |
| Dead hero-video code in `main.js` | Removed |
| Outbound calls (Resend, Google) had no timeout; a hung upstream would hold the function | 8 s `AbortSignal.timeout` on all three |
| Rate-limit key trusted raw `X-Forwarded-For` | Now keyed on `CF-Connecting-IP` (set by Cloudflare's edge) |
| Body cap relied on `Content-Length` only | Also enforced on the parsed payload |
| Form a11y: no `aria-invalid`/`aria-describedby`, no focus handling, no timeout feedback | Added; focus moves to first error and to the thank-you panel; 15 s client timeout |
| No 404 page, no `noscript` fallback, relative `og:image`, no tap-to-call | Added `404.html`, noscript note, absolute og:image (swap domain at launch), `tel:` link |

### Host migration verification (Cloudflare `wrangler pages dev`, 2026-11-24)
| Check | Result |
|---|---|
| CSP, HSTS, X-Frame-Options, nosniff, Referrer/Permissions-Policy, COOP/CORP on `/` | present |
| `/assets/*` cache header, `/privacy` clean URL, unknown path returns 404 page | pass |
| `docs/`, `package.json`, `.env.example`, `wrangler.toml`, `functions/` requested over HTTP | all 404 (not published) |
| API: GET 405, foreign origin 403, valid but unconfigured 502 | pass |

### Iteration 2: languages, SEO, gradients (2026-11-24)
Design decisions:
- Separate crawlable URLs per language instead of JS text-swapping: search engines index each language, the strict CSP stays intact, and the switcher works without JavaScript.
- One template + three locale files + `scripts/build.mjs`. A missing translation key fails the build rather than shipping blank text. Phone number and domain live only in `scripts/site.config.json`, which removed the earlier duplicated number.
- Form option values stay English so the API allow-list and the owner's Sheet stay consistent; only labels are translated. Form messages are chosen client-side by HTTP status, so server text is never shown to visitors.
- Devanagari: no letter-spacing, roomier line height, larger small text, system Devanagari fonts as fallback (the self-hosted Latin fonts have no Devanagari glyphs).
- Language choice is remembered only after an explicit click, and applied only when returning to `/`; crawlers and first-time visitors are never redirected (Google guidance).
Verification:
| Check | Result |
|---|---|
| `npm test`: locale parity, no unresolved tokens, hreflang x4, WhatsApp/tel link target and localized message on every page, no inline script/style/handlers, English option values, JSON-LD parse, one h1, sitemap, robots | 47 pass |
| Headless Chrome render, 1360 px: English, Hindi | no clipping, gradients render, FAQ/contact/footer present |
| Headless Chrome render, 500 px: Marathi | fits, no horizontal overflow (a 390 px window shot looked cropped only because headless Chrome enforces about 500 px minimum) |
| Not run | real-phone check; language-preference redirect; Google rich-results test (needs live URL) |
Known limits: privacy page and 404 are English only (legal text should be translated by a professional); hi/mr copy written by the assistant and needs native review.

### Iteration 3: flat video and watermark (2026-11-24)
- New video `video_2026-11-24_13-46-56.mp4` (576x1024, 13.7 s, H.264 + AAC) renamed `beena-flats.mp4` and shown beside the chawl walkthrough; only one plays at a time.
- Watermark design: wordmark + phone number, 72% opacity, centred in the lower third (not in a corner, so a simple crop does not remove it, and clear of the player controls).
- Masters moved to `media-src/` (git-ignored). Verified over HTTP: `/media-src/...` returns 404.
- Blocked: installing `ffmpeg-static` (downloads a binary) was declined by the environment, so the video burn-in has NOT run. Until it does, `public/assets/video/*.mp4` are the clean originals and must not be deployed.
- Tests: 49 pass, including that every referenced asset exists and both videos are on all three pages.
- Footer: developer credit "Website developed by Vishwajeet Singh" (link pending: set `developerUrl` in `scripts/site.config.json`). Footer logo fixed: the CSS white filter had turned the icon into a blank white square, so a dedicated light variant `assets/logo-light.svg` is used on the dark footer. 50 tests pass.

### Test checklist before go-live
0. Run `npm run watermark` and confirm both videos show the mark before deploying.
1. Submit the form with empty fields, bad phone, no consent: each shows an inline error.
2. Submit valid data: thank-you panel shows, email arrives, a row appears in the Sheet.
3. Fill the hidden "website" field via devtools: request returns 200 but nothing is stored.
4. Submit 6 times in 10 minutes: 6th returns 429.
5. WhatsApp buttons (header, thank-you, contact, floating): open the right chat with the message.
6. Check headers at securityheaders.com or `curl -I`; confirm no CSP violations in the browser console.
7. Play the video on Android and iPhone.

---

## 3. Operations

### Deploy runbook
Follow `docs/DEPLOY.md` (click-by-click, with costs).
1. Replace placeholders (`public/assets/js/config.js`, domain in `public/index.html`, `robots.txt`, `sitemap.xml`).
2. Create the Google Sheet, service account and Resend key (README sections 2 and 3).
3. Add secrets in Cloudflare Pages, then `npm run deploy`.
4. Add the domain; confirm HTTPS.
5. Run the test checklist above on production.

### Monitoring
- Cloudflare Pages real-time logs: search for `email delivery failed` or `sheet delivery failed`. One failing channel does not lose the lead; fix it the same day.
- Weekly: open the Sheet and confirm rows match the emails received.
- Spam response ladder: Cloudflare WAF rate-limit rule on `/api/lead`, then Cloudflare Turnstile.

### Maintenance
- Rotate the Resend key and the Google service-account key every 6 months or when staff change.
- Keep the Sheet shared only with the service account and the owner(s).
- Delete leads on request (privacy page promises this).
- Replace the video and photos by overwriting files in `public/assets/video` and `public/assets/img`; keep the video under about 15 MB.

### Next iteration backlog
1. Photos and video for plots, villas, flats and galas.
2. Address, map link (outbound link only, to keep the CSP), RERA number.
3. ~~Tap-to-call~~ done: the displayed phone is a `tel:` link.
4. Privacy-friendly analytics (self-hosted or cookieless) if the owner wants conversion numbers.
5. Hindi / Marathi toggle for local buyers.
