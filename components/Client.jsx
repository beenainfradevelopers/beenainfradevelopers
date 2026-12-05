"use client";
import { useEffect, useRef, useState } from "react";

const KEY = "beena-lang";

/** Preselects the enquiry type and tells the form, so the choice is shown at its top. */
function choose(value) {
  const select = document.getElementById("interest");
  if (!select) return;
  select.value = value;
  window.dispatchEvent(new CustomEvent("beena:pick", { detail: value }));
}

/** Language preference, one-video-at-a-time, and tile-to-form preselection. */
export function PageBehaviour() {
  useEffect(() => {
    let pref = null;
    try { pref = localStorage.getItem(KEY); } catch { /* storage blocked */ }
    // Only returning visitors on "/" are redirected; crawlers and first visits never are.
    const path = { "hi-Latn": "hinglish", hi: "hi", mr: "mr" }[pref];
    if (location.pathname === "/" && path) {
      location.replace(`/${path}/${location.search}${location.hash}`);
      return;
    }
    const click = (e) => {
      const lang = e.target.closest("[data-lang]");
      if (lang) { try { localStorage.setItem(KEY, lang.dataset.lang); } catch { /* ignore */ } }
      const pick = e.target.closest("[data-pick]");
      const select = document.getElementById("interest");
      if (pick && select) choose(pick.dataset.pick);
    };
    const play = (e) => {
      document.querySelectorAll("video").forEach((v) => { if (v !== e.target) v.pause(); });
    };
    document.addEventListener("click", click);
    document.addEventListener("play", play, true);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("play", play, true);
    };
  }, []);
  return null;
}

const tag = (v) => String(v || "").replace(/[^\w.\-\s]/g, "").trim().slice(0, 30);

function validate(d, t) {
  const errors = {};
  if (d.name.trim().length < 2) errors.name = t.err_name;
  const digits = d.phone.replace(/\D/g, "");
  if (!/^[+\d][\d\s\-()]{6,19}$/.test(d.phone.trim()) || digits.length < 10 || digits.length > 15) errors.phone = t.err_phone;
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) errors.email = t.err_email;
  if (!d.interest) errors.interest = t.err_interest;
  if (!d.consent) errors.consent = t.err_consent;
  return errors;
}

// Values stay English for the API allow-list and the owner's Sheet; only labels are translated.
const OPTIONS = [
  ["Villa plot (land)", "opt_plot"], ["Villa", "opt_villa"], ["Flat", "opt_flat"], ["1 BHK chawl room", "opt_1bhk"],
  ["1 RK chawl room", "opt_1rk"], ["Commercial gala", "opt_gala"], ["Construction services", "opt_construction"], ["Other", "opt_other"]
];

export function LeadForm({ code, t, wa }) {
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const loadedAt = useRef(0);
  const thanks = useRef(null);
  const [picked, setPicked] = useState("");
  useEffect(() => {
    const on = (e) => setPicked(e.detail);
    window.addEventListener("beena:pick", on);
    return () => window.removeEventListener("beena:pick", on);
  }, []);
  const chosen = OPTIONS.find(([v]) => v === picked);
  useEffect(() => { loadedAt.current = Date.now(); }, []);
  useEffect(() => { if (done) thanks.current?.focus(); }, [done]);

  async function submit(e) {
    e.preventDefault();
    if (sending) return;
    const f = e.currentTarget;
    const el = (n) => f.elements.namedItem(n);
    const q = new URLSearchParams(location.search);
    const d = {
      name: el("name").value, phone: el("phone").value, email: el("email").value,
      interest: el("interest").value, message: el("message").value, website: el("website").value,
      consent: el("consent").checked, elapsed: Date.now() - loadedAt.current, lang: code,
      source: ["utm_source", "utm_medium", "utm_campaign"].map((k) => tag(q.get(k))).filter(Boolean).join("/")
    };
    const bad = validate(d, t.js);
    setErrors(bad);
    setStatus("");
    const first = Object.keys(bad)[0];
    if (first) { el(first).focus(); return; }
    setSending(true);
    try {
      const r = await fetch("/api/lead", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d),
        credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout?.(15000)
      });
      if (!r.ok) throw Object.assign(new Error("http"), { status: r.status });
      setDone(true);
    } catch (err) {
      setStatus(err.name === "TimeoutError" ? t.js.err_timeout : err.status === 429 ? t.js.err_rate : err.status === 502 ? t.js.err_server : t.js.err_generic);
      setSending(false);
    }
  }

  const aria = (n) => (errors[n] ? { "aria-invalid": true, "aria-describedby": "err-" + n } : {});
  const err = (n) => <span className="err" id={"err-" + n} role="alert">{errors[n]}</span>;

  if (done) {
    return (
      <div className="thanks" ref={thanks} tabIndex={-1}>
        <h3>{t.thanks_h}</h3>
        <p>{t.thanks_p}</p>
        <a className="btn btn-wa" href={wa} target="_blank" rel="noopener noreferrer">{t.btn_chat}</a>
      </div>
    );
  }
  return (
    <form className="form" method="post" action="/api/lead" noValidate onSubmit={submit}>
      {chosen && <p className="picked wide" role="status">{t.f_interest}: <strong>{t[chosen[1]]}</strong></p>}
      <div className="field">
        <label htmlFor="name">{t.f_name}</label>
        <input id="name" name="name" autoComplete="name" maxLength={80} required {...aria("name")} />
        {err("name")}
      </div>
      <div className="field">
        <label htmlFor="phone">{t.f_phone}</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+91 98765 43210" required {...aria("phone")} />
        {err("phone")}
      </div>
      <div className="field">
        <label htmlFor="email">{t.f_email} <span className="opt">{t.f_opt}</span></label>
        <input id="email" name="email" type="email" autoComplete="email" maxLength={120} {...aria("email")} />
        {err("email")}
      </div>
      <div className="field">
        <label htmlFor="interest">{t.f_interest}</label>
        <select id="interest" name="interest" required defaultValue="" onChange={(e) => setPicked(e.target.value)} {...aria("interest")}>
          <option value="">{t.f_select}</option>
          {OPTIONS.map(([v, k]) => <option key={v} value={v}>{t[k]}</option>)}
        </select>
        {err("interest")}
      </div>
      <div className="field wide">
        <label htmlFor="message">{t.f_message} <span className="opt">{t.f_opt}</span></label>
        <textarea id="message" name="message" rows={3} maxLength={500} />
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="wide">
        <label className="consent">
          <input type="checkbox" id="consent" name="consent" required {...aria("consent")} />
          <span dangerouslySetInnerHTML={{ __html: t.consent_html.replace("/privacy.html", "/privacy/") }} />
        </label>
        {err("consent")}
      </div>
      <div className="wide">
        <button className="btn btn-solid btn-block" type="submit" disabled={sending}>{sending ? t.js.sending : t.submit}</button>
        <p className="status" role="status" aria-live="polite">{status}</p>
      </div>
    </form>
  );
}

/** Hero finder: choose a type, then land on the enquiry form with it selected. */
export function Finder({ t }) {
  const [value, setValue] = useState("1 BHK chawl room");
  const go = (e) => {
    e.preventDefault();
    choose(value);
    document.getElementById("sheet")?.scrollIntoView();
  };
  return (
    <form className="finder" onSubmit={go} action="#enquire">
      <label htmlFor="find">{t.find_h}</label>
      <select id="find" value={value} onChange={(e) => setValue(e.target.value)}>
        {OPTIONS.map(([v, k]) => <option key={v} value={v}>{t[k]}</option>)}
      </select>
      <button className="btn btn-gold" type="submit">{t.find_btn}</button>
    </form>
  );
}

const rupees = (n) => "\u20b9" + Math.round(n).toLocaleString("en-IN");

/** Standard reducing-balance EMI. An estimate for the visitor, not an offer. */
export function Emi({ t, wa }) {
  const [amount, setAmount] = useState(1000000);
  const [rate, setRate] = useState(9);
  const [years, setYears] = useState(15);
  const r = rate / 1200, n = years * 12;
  const emi = (amount * r) / (1 - Math.pow(1 + r, -n));
  const row = (id, label, value, set, min, max, step, shown, spoken) => (
    <div className="range">
      <label htmlFor={id}>{label}<output>{shown}</output></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={spoken} onChange={(e) => set(Number(e.target.value))} />
    </div>
  );
  return (
    <div className="emi">
      <div className="emi-inputs">
        {row("emi-amount", t.emi_amount, amount, setAmount, 100000, 5000000, 50000, rupees(amount), rupees(amount))}
        {row("emi-rate", t.emi_rate, rate, setRate, 7, 16, 0.25, rate + "%", rate + "%")}
        {row("emi-years", t.emi_years, years, setYears, 1, 30, 1, years, `${t.emi_years}: ${years}`)}
      </div>
      <div className="emi-result">
        <span>{t.emi_month}</span>
        <strong aria-live="polite">{rupees(emi)}</strong>
        <p>{t.emi_note}</p>
        <a className="btn btn-gold" href={wa} target="_blank" rel="noopener noreferrer">{t.btn_chat}</a>
      </div>
    </div>
  );
}
