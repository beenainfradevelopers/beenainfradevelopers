# Deploy guide: Cloudflare Pages

Follow in order. Tick each box as you go.

## Costs
| Item | Cost |
|---|---|
| Cloudflare Pages hosting, SSL, bandwidth, `*.pages.dev` address | Free (commercial use allowed) |
| Function requests | Free up to 100,000 per day (a lead site uses a few) |
| Resend email | Free up to 3,000 emails per month (100 per day) |
| Google Sheets API | Free |
| Domain `.in` | about Rs 500-800 first year, Rs 700-1,000 renewal |
| Domain `.com` | about Rs 900-1,300 per year |
| **Total with domain** | **about Rs 1,000 per year** |
| **Total without domain** | **Rs 0** |

Prices are approximate and change; confirm on the provider pages before paying.

## Step 0. Accounts you need (all free to create)
- [ ] Cloudflare account: https://dash.cloudflare.com/sign-up
- [ ] Google account (for the Sheet and Cloud Console)
- [ ] Resend account: https://resend.com (only needed for email, which needs a domain)
- [ ] Node.js 20 or newer installed on your PC

## Step 1. Fill in the placeholders
- [ ] `scripts/site.config.json`: phone/WhatsApp number (already set to 917385922177) and, later, `siteUrl` (your domain). Then run `npm run build`.
- [ ] Have a Hindi and a Marathi speaker read `locales/hi.json` and `locales/mr.json` once.

## Step 2. Google Sheet (follow README section 2)
- [ ] Create the Sheet with a `Leads` tab and the header row.
- [ ] Create the service account, download its JSON key, share the Sheet with its email as Editor.
- [ ] Keep the JSON file private. Never commit or paste it anywhere.

## Step 3. First deploy (free address, no domain needed)
```
cd beena-infra
npm install
npx wrangler login          # opens browser, approve
npm run deploy              # first run asks to create the project: answer yes, production branch: main
```
Your site is now live at `https://beena-infra.pages.dev`.

If you connect GitHub instead of using `npm run deploy`: Pages build command `npm install && npm run build`, output directory `public`.

## Step 4. Add the secrets
Cloudflare dashboard > Workers & Pages > beena-infra > Settings > Variables and Secrets > Add (type **Secret**) for Production:
- [ ] `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- [ ] `GOOGLE_PRIVATE_KEY` (paste the whole key including the `\n` characters as in the JSON)
- [ ] `GOOGLE_SHEET_ID`
- [ ] `GOOGLE_SHEET_TAB` = `Leads`
- [ ] `RESEND_API_KEY`, `LEAD_TO_EMAIL`, `LEAD_FROM_EMAIL` (once you have a domain; the Sheet works without them)

Run `npm run deploy` once more so the function picks them up.

## Step 5. Test on the live address
Run the test checklist in `docs/AIDLC.md`. At minimum: submit the form, see the row in the Sheet, click every WhatsApp button, play the video on a phone.

## Step 6. Add your own domain
1. [ ] Buy the domain from a registrar. Easiest: buy or transfer it to Cloudflare itself (Domain Registration in the dashboard, sold at cost), because DNS then needs no extra setup.
2. [ ] Pages project > Custom domains > Set up a domain > enter `www.yourdomain.in` > follow the prompts (Cloudflare adds the DNS record and SSL automatically).
3. [ ] Also add the bare domain (`yourdomain.in`) and set a redirect to `www`.
4. [ ] Set `siteUrl` in `scripts/site.config.json` to your domain, then `npm run deploy` (it rebuilds canonical, hreflang, sitemap and robots).
5. [ ] Resend: add the domain, copy the DNS records it shows into Cloudflare DNS, wait for "Verified", then set the three email secrets from Step 4.
6. [ ] Optional hardening: set `ALLOWED_ORIGINS=https://www.yourdomain.in,https://yourdomain.in`.

## Step 6b. Search engines (do after the domain is live)
- [ ] Google Search Console (https://search.google.com/search-console): add the domain, verify via Cloudflare DNS, submit `https://yourdomain/sitemap.xml`.
- [ ] Bing Webmaster Tools: import the site from Search Console.
- [ ] Create a free Google Business Profile for Beena Infra & Developers (address, phone, hours). This matters most for local searches like "plots in Boisar".
- [ ] Test share previews: paste the URL in WhatsApp; check https://search.google.com/test/rich-results for the FAQ markup.

## Step 6c. Running ads
Use one link per campaign and language, for example:
`https://yourdomain/mr/?utm_source=facebook&utm_medium=cpc&utm_campaign=plots-diwali`
Send Marathi ads to `/mr/`, Hindi ads to `/hi/`. Every lead's Source column then shows which ad and language produced it.

## Step 7. Spam and limits
- [ ] Cloudflare > Security > WAF > Rate limiting rules: 10 requests per minute per IP on path `/api/lead` (free plan allows one rule).
- [ ] Turn on "Always Use HTTPS" (SSL/TLS > Edge Certificates).

## Step 8. After launch
- Weekly: compare Sheet rows with received emails.
- Watch logs: Pages project > Functions > Real-time logs; look for `delivery failed`.
- Rotate the Resend key and Google key every 6 months.
- Updating the site later: edit files, run `npm run deploy`.
