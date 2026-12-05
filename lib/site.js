import config from "../scripts/site.config.json";
import en from "../locales/en.json";
import hi from "../locales/hi.json";
import mr from "../locales/mr.json";
import { checkDeveloper, checkLocaleParity, LANGS } from "./checks.mjs";

export const locales = { en, hi, mr };
checkLocaleParity(locales);
checkDeveloper(config);

export { LANGS };
export const site = config;
export const demo = config.sampleData;
export const base = config.siteUrl.replace(/\/$/, "");
export const tel = "tel:+" + config.phoneDigits;
export const instagramUrl = `https://www.instagram.com/${config.instagramHandle}/`;
export const waLink = (t) => `https://wa.me/${config.phoneDigits}?text=${encodeURIComponent(t.wa_message)}`;

export function metadataFor(code) {
  const t = locales[code];
  const lang = LANGS.find((l) => l.code === code);
  const dev = config.developerName.trim();
  const image = base + "/assets/img/og.png";
  return {
    metadataBase: new URL(base),
    verification: config.googleSiteVerification ? { google: config.googleSiteVerification } : undefined,
    title: t.meta_title,
    description: t.meta_desc,
    robots: "index, follow, max-image-preview:large",
    authors: dev ? [{ name: dev }] : undefined,
    referrer: "strict-origin-when-cross-origin",
    icons: { icon: "/assets/favicon.svg" },
    alternates: {
      canonical: base + lang.path,
      languages: { ...Object.fromEntries(LANGS.map((l) => [l.code, base + l.path])), "x-default": base + "/" }
    },
    openGraph: {
      type: "website", siteName: config.name, locale: lang.og, url: base + lang.path,
      title: t.og_title, description: t.og_desc,
      images: [{ url: image, width: 1200, height: 630, alt: t.og_alt }]
    },
    twitter: { card: "summary_large_image", title: t.og_title, description: t.og_desc, images: [image] },
    other: { "geo.region": "IN-MH", "geo.placename": "Boisar" }
  };
}

/** Structured data. Sample address, RERA and prices are deliberately left out. */
export function jsonLd(code) {
  const t = locales[code];
  const canonical = base + LANGS.find((l) => l.code === code).path;
  const videos = [
    { file: "beena-showcase.mp4", cap: "vid1_cap", duration: "PT1M8S", thumb: "/assets/img/room.jpg" },
    { file: "beena-flats.mp4", cap: "vid2_cap", duration: "PT14S", thumb: "/assets/img/og.png" }
  ];
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "RealEstateAgent", "@id": base + "/#business", name: config.name, url: canonical,
        image: base + "/assets/img/og.png", logo: base + "/assets/logo.svg",
        telephone: "+" + config.phoneDigits, description: t.meta_desc, inLanguage: code,
        knowsLanguage: ["en", "hi", "mr"],
        address: [locales.en.addr1, locales.en.addr2].map((streetAddress) => ({ "@type": "PostalAddress", streetAddress, addressLocality: "Boisar", addressRegion: "Maharashtra", addressCountry: "IN" })),
        areaServed: [{ "@type": "City", name: "Boisar" }, { "@type": "AdministrativeArea", name: "Palghar" }],
        contactPoint: { "@type": "ContactPoint", telephone: "+" + config.phoneDigits, contactType: "sales", availableLanguage: ["English", "Hindi", "Marathi"] },
        sameAs: [instagramUrl]
      },
      {
        "@type": "FAQPage", "@id": canonical + "#faq", inLanguage: code,
        mainEntity: [1, 2, 3, 4].map((i) => ({ "@type": "Question", name: t[`faq${i}_q`], acceptedAnswer: { "@type": "Answer", text: t[`faq${i}_a`] } }))
      },
      ...videos.map((v) => ({
        "@type": "VideoObject", name: t[v.cap], description: t.show_sub, thumbnailUrl: base + v.thumb,
        uploadDate: "2026-11-24", duration: v.duration, contentUrl: base + "/assets/video/" + v.file
      }))
    ]
  }).replace(/</g, "\\u003c");
}
