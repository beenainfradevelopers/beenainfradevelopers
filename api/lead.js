// Vercel entry point for /api/lead. The logic is shared with the Cloudflare function.
import { handle } from "../functions/api/lead.js";

export const config = { runtime: "edge" };

export default function lead(request) {
  // The shared handler rate-limits on CF-Connecting-IP. On Vercel, use the edge-set x-real-ip instead.
  const headers = new Headers(request.headers);
  headers.set("cf-connecting-ip", request.headers.get("x-real-ip") || "unknown");
  return handle(new Request(request, { headers }), process.env);
}
