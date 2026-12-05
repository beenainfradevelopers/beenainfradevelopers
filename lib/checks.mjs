export const LANGS = [
  { code: "en", path: "/", label: "English", og: "en_IN" },
  { code: "hi-Latn", path: "/hinglish/", label: "Hinglish", og: "hi_IN" },
  { code: "hi", path: "/hi/", label: "हिन्दी", og: "hi_IN" },
  { code: "mr", path: "/mr/", label: "मराठी", og: "mr_IN" }
];

/** Throws if locales differ in keys: a missing translation must fail the build, not ship blank. */
export function checkLocaleParity(locales) {
  const keysOf = (o) => Object.keys(o).filter((k) => k !== "js").sort();
  const base = keysOf(locales.en), baseJs = Object.keys(locales.en.js).sort();
  for (const { code } of LANGS) {
    const missing = base.filter((k) => !(k in locales[code]));
    const extra = keysOf(locales[code]).filter((k) => !base.includes(k));
    const jsDiff = baseJs.filter((k) => !(k in (locales[code].js || {})));
    if (missing.length || extra.length || jsDiff.length)
      throw new Error(`locale "${code}" mismatch. missing: ${[...missing, ...jsDiff]} extra: ${extra}`);
    for (const k of base) if (!String(locales[code][k]).trim()) throw new Error(`locale "${code}" key "${k}" is empty`);
  }
}

/** Only https links are accepted for the footer credit (blocks javascript:/data: URLs). */
export function checkDeveloper({ developerName = "", developerUrl = "" }) {
  const name = developerName.trim(), url = developerUrl.trim();
  if (url && !/^https:\/\/[^\s"'<>]+$/.test(url)) throw new Error("developerUrl must be a valid https:// link");
  if (url && !name) throw new Error("developerUrl is set but developerName is empty");
}
