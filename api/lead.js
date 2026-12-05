// Vercel entry point for /api/lead. Validation and delivery are shared with the Cloudflare function.
// Runs on Node (not Edge) because Gmail needs an SMTP connection.
import nodemailer from "nodemailer";
import { handle } from "../functions/api/lead.js";

/** Returns a sender when GMAIL_USER and GMAIL_APP_PASSWORD are set, else undefined. */
export function gmailSender(env, createTransport = nodemailer.createTransport) {
  const user = String(env.GMAIL_USER || "").trim();
  // Google shows app passwords in groups of four; the spaces are not part of the password.
  const pass = String(env.GMAIL_APP_PASSWORD || "").replace(/\s/g, "");
  if (!user || !pass) return undefined;
  const to = String(env.LEAD_TO_EMAIL || "").trim() || user;
  return (mail) =>
    createTransport({ service: "gmail", auth: { user, pass }, connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 8000 })
      .sendMail({ from: { name: "Beena Website", address: user }, to, ...mail });
}

export default {
  fetch(request) {
    // The shared handler rate-limits on CF-Connecting-IP. On Vercel, use the edge-set x-real-ip instead.
    const headers = new Headers(request.headers);
    headers.set("cf-connecting-ip", request.headers.get("x-real-ip") || "unknown");
    return handle(new Request(request, { headers }), { ...process.env, sendMail: gmailSender(process.env) });
  }
};
