/**
 * Burns the Beena watermark into the master videos and writes the web copies.
 *   media-src/video/showcase.mp4 -> public/assets/video/beena-showcase.mp4 (+ poster.jpg)
 *   media-src/video/flats.mp4    -> public/assets/video/beena-flats.mp4
 * Masters are never modified or published. Requires ffmpeg:
 *   - on PATH (winget install Gyan.FFmpeg), or
 *   - set FFMPEG to its full path.
 * The watermark image is media-src/watermark.png (created by scripts/watermark-images.ps1).
 * Run: npm run watermark
 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const MARK = join(ROOT, "media-src", "watermark.png");

const JOBS = [
  { from: "media-src/video/showcase.mp4", to: "public/assets/video/beena-showcase.mp4", poster: "public/assets/video/poster.jpg" },
  { from: "media-src/video/flats.mp4", to: "public/assets/video/beena-flats.mp4" }
];

function videoWidth(file) {
  // Minimal MP4 header read: first track with non-zero size.
  const buf = readFileSync(file);
  let found = 0;
  (function walk(o, end) {
    while (o + 8 <= end && !found) {
      let size = buf.readUInt32BE(o); const type = buf.toString("latin1", o + 4, o + 8);
      if (size < 8) return;
      if (["moov", "trak"].includes(type)) walk(o + 8, o + size);
      else if (type === "tkhd") {
        const v = buf[o + 8], off = o + 8 + (v ? 88 : 76);
        const w = buf.readUInt32BE(off) / 65536;
        if (w > 0) found = w;
      }
      o += size;
    }
  })(0, buf.length);
  if (!found) throw new Error("could not read video width from " + file);
  return found;
}

function run(args) {
  const r = spawnSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
  if (r.error) {
    console.error(`\nffmpeg not found (tried "${FFMPEG}"). Install it (winget install Gyan.FFmpeg) or set FFMPEG to its full path.`);
    process.exit(1);
  }
  if (r.status !== 0) process.exit(r.status || 1);
}

if (!existsSync(MARK)) {
  console.error("Missing media-src/watermark.png. Run: powershell -ExecutionPolicy Bypass -File scripts/watermark-images.ps1");
  process.exit(1);
}

for (const job of JOBS) {
  const input = join(ROOT, job.from), output = join(ROOT, job.to);
  if (!existsSync(input)) { console.error("missing master:", job.from); process.exit(1); }
  // Mark spans 70% of the video width (kept even for H.264), centred, in the lower part above the player controls.
  const mw = Math.round((videoWidth(input) * 0.7) / 2) * 2;
  const filter =
    `[1:v]format=rgba,colorchannelmixer=aa=0.72,scale=${mw}:-1[wm];` +
    `[0:v][wm]overlay=x=(W-w)/2:y=H*0.78:format=auto,format=yuv420p[v]`;
  console.log("watermarking", job.from);
  run(["-i", input, "-i", MARK, "-filter_complex", filter, "-map", "[v]", "-map", "0:a?",
    "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-profile:v", "high", "-movflags", "+faststart", "-c:a", "copy", output]);
  console.log("  ->", job.to, (statSync(output).size / 1048576).toFixed(1) + " MB");
  if (job.poster) {
    run(["-ss", "1", "-i", output, "-frames:v", "1", "-q:v", "3", join(ROOT, job.poster)]);
    console.log("  ->", job.poster);
  }
}
