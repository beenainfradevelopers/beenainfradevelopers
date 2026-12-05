import { readFileSync } from "node:fs";

const { siteUrl } = JSON.parse(readFileSync(new URL("./site.config.json", import.meta.url), "utf8"));
if (siteUrl.includes("example.com")) {
  console.error("Deploy blocked: set siteUrl in scripts/site.config.json to the real domain.");
  process.exit(1);
}
