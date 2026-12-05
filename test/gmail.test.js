import test from "node:test";
import assert from "node:assert/strict";
import { gmailSender } from "../api/lead.js";
import { handle } from "../functions/api/lead.js";

test("Gmail is off until both settings exist", () => {
  assert.equal(gmailSender({}), undefined);
  assert.equal(gmailSender({ GMAIL_USER: "a@gmail.com" }), undefined);
});

test("a lead is emailed through Gmail to the owner", async () => {
  const sent = [];
  const sendMail = gmailSender(
    { GMAIL_USER: "owner@gmail.com", GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop" },
    (options) => ({ sendMail: async (mail) => sent.push({ options, mail }) })
  );
  const body = { name: "Asha Patil", phone: "+91 98765 43210", email: "asha@example.com", interest: "Flat", message: "<b>hi</b>", consent: true, website: "", elapsed: 5000 };
  const res = await handle(new Request("https://site.test/api/lead", {
    method: "POST",
    headers: { origin: "https://site.test", "content-type": "application/json", "cf-connecting-ip": "7.7.7.7" },
    body: JSON.stringify(body)
  }), { sendMail });
  assert.equal(res.status, 200);
  assert.equal(sent[0].options.auth.pass, "abcdefghijklmnop");
  assert.equal(sent[0].mail.to, "owner@gmail.com");
  assert.equal(sent[0].mail.replyTo, "asha@example.com");
  assert.match(sent[0].mail.html, /Asha Patil/);
  assert.ok(!sent[0].mail.html.includes("<b>hi</b>"));
});
