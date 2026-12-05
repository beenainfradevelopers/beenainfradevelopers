import { LeadForm, PageBehaviour } from "./Client";
import { demo, instagramUrl, jsonLd, LANGS, locales, site, tel, waLink } from "../lib/site";

export default function Home({ code }) {
  const t = locales[code];
  const wa = waLink(t);
  const ext = { target: "_blank", rel: "noopener noreferrer" };
  // Sample address, RERA and prices are never shown to visitors.
  const real = !demo.isSample;
  const offers = [
    { id: "rooms", h: t.row_rooms_h, p: t.row_rooms_p, v: "", asks: [["1 RK", "1 RK chawl room"], ["1 BHK", "1 BHK chawl room"]], prices: [["1 RK", "rk"], ["1 BHK", "bhk"]], img: "room" },
    { id: "flats", h: t.row_flats_h, p: t.row_flats_p, v: "Flat", prices: [["", "flat"]], img: "flat" },
    { id: "plots", h: t.row_plots_h, p: t.row_plots_p, v: "Villa plot (land)", prices: [["", "plot"]] },
    { id: "villas", h: t.row_villas_h, p: t.row_villas_p, v: "Villa", prices: [["", "villa"]] },
    { id: "galas", h: t.row_galas_h, p: t.row_galas_p, v: "Commercial gala", prices: [["", "gala"]] }
  ];
  const photos = [
    ["room", t.alt_room2, t.cap_living], ["kitchen", t.alt_kitchen2, t.cap_kplat],
    ["bath", t.alt_bath, t.cap_wash], ["lane", t.alt_lane2, t.cap_rowrooms]
  ];
  const dev = site.developerName.trim();

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(code) }} />
      <PageBehaviour />
      <a className="skip" href="#main">{t.skip}</a>

      <header className="head">
        <div className="wrap bar">
          <a href="#main" className="brand" aria-label={t.brand_label}><picture><source srcSet="/assets/logo-light.svg" media="(prefers-color-scheme: dark)" /><img src="/assets/logo.svg" alt={site.name} width="220" height="48" /></picture></a>
          <nav className="nav" aria-label={t.nav_label}>
            <a href="#offerings">{t.nav_offer}</a>
            <a href="#showcase">{t.nav_watch}</a>
            <a href="#construction">{t.nav_build}</a>
            <a href="#contact">{t.nav_contact}</a>
          </nav>
          <nav className="lang" aria-label={t.lang_label}>
            {LANGS.map((l) => (
              <a key={l.code} href={l.path} lang={l.code} hrefLang={l.code} data-lang={l.code} aria-current={l.code === code ? "true" : undefined}>{l.label}</a>
            ))}
          </nav>
          <a className="btn btn-wa head-wa" href={wa} {...ext}>{t.btn_wa}</a>
        </div>
      </header>

      <main id="main">
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <h1 dangerouslySetInnerHTML={{ __html: t.hero_h1_html }} />
              <p className="lead">{t.hero_lead}</p>
              <div className="actions">
                <a className="btn btn-primary" href="#enquire">{t.cta_details}</a>
                <a className="btn btn-plain" href={wa} {...ext}>{t.btn_chat}</a>
              </div>
            </div>
            <figure className="hero-photo">
              <img src="/assets/img/flat.jpg" alt={t.alt_flat} width="530" height="942" fetchPriority="high" />
              <figcaption>{t.hero_cap}</figcaption>
            </figure>
          </div>
          <ul className="wrap facts">
            {["land", "team", "direct"].map((k) => <li key={k}><strong>{t[`fact_${k}`]}</strong><span>{t[`fact_${k}_p`]}</span></li>)}
          </ul>
        </section>

        <section className="deal" aria-labelledby="deal-h">
          <div className="wrap deal-box">
            <h2 id="deal-h">{t.offer_h}</h2>
            <ul>{["station", "emi", "types", "visit"].map((k) => <li key={k}>{t[`offer_${k}`]}</li>)}</ul>
            <div className="actions">
              <a className="btn btn-primary" href="#enquire">{t.visit_btn}</a>
              <a className="btn btn-plain" href={wa} {...ext}>{t.btn_chat}</a>
            </div>
            <p>{t.offer_terms}</p>
          </div>
        </section>

        <section className="offers tint" id="offerings">
          <div className="wrap">
            <div className="sec-head"><h2>{t.off_h}</h2><p>{t.off_sub}</p></div>
            <div className="cards">
              {offers.map((o) => (
                <article key={o.id} className={"card" + (o.img ? " has-photo" : "")}>
                  {o.img && <img src={`/assets/img/${o.img}.jpg`} alt="" width="530" height="942" loading="lazy" />}
                  <div className="card-body">
                    <h3>{o.h}</h3>
                    <p>{o.p}</p>
                    <div className="prices">
                      {real && o.prices.some(([, k]) => demo.prices[k])
                        ? o.prices.map(([label, k]) => demo.prices[k] && <p key={k}>{label} {t.price_from} <b>{demo.prices[k]}</b></p>)
                        : <p>{t.price_req}</p>}
                    </div>
                    <div className="asks">
                      {(o.asks || [["", o.v]]).map(([label, v]) => (
                        <a key={v} className="btn btn-quiet" href="#enquire" data-pick={v}>{t.ask}{label && `: ${label}`}</a>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="check">
          <div className="wrap">
            <div className="sec-head"><h2>{t.check_h}</h2><p>{t.check_p}</p></div>
            <ol className="steps">{[1, 2, 3].map((i) => <li key={i}><h3>{t[`c${i}_h`]}</h3><p>{t[`c${i}_p`]}</p></li>)}</ol>
            <div className="actions">
              <a className="btn btn-primary" href="#enquire">{t.visit_btn}</a>
              <a className="btn btn-plain" href="https://maharera.maharashtra.gov.in/" {...ext}>{t.rera_link}</a>
            </div>
          </div>
        </section>

        <section className="show tint" id="showcase">
          <div className="wrap sec-head"><h2>{t.show_h}</h2><p>{t.show_sub}</p></div>
          <div className="wrap reel">
            <figure className="film">
              <video controls playsInline preload="metadata" poster="/assets/video/poster.jpg">
                <source src="/assets/video/beena-showcase.mp4" type="video/mp4" />{t.video_fallback}
              </video>
              <figcaption>{t.vid1_cap}</figcaption>
            </figure>
            <figure className="film">
              <video controls playsInline preload="metadata" poster="/assets/video/poster-flats.jpg">
                <source src="/assets/video/beena-flats.mp4" type="video/mp4" />{t.video_fallback}
              </video>
              <figcaption>{t.vid2_cap}</figcaption>
            </figure>
            <div className="shots">
              {photos.map(([f, alt, cap]) => (
                <figure key={f}><img src={`/assets/img/${f}.jpg`} alt={alt} width="474" height="850" loading="lazy" /><figcaption>{cap}</figcaption></figure>
              ))}
            </div>
          </div>
          <p className="wrap"><a className="btn btn-primary" href="#enquire">{t.show_btn}</a></p>
        </section>

        <section className="build" id="construction">
          <div className="wrap sec-head"><h2>{t.con_h}</h2><p>{t.con_sub}</p></div>
          <ol className="wrap stages">
            {[1, 2, 3, 4].map((i) => <li key={i}><h3>{t[`st${i}_h`]}</h3><p>{t[`st${i}_p`]}</p></li>)}
          </ol>
          <p className="wrap"><a className="btn btn-primary" href="#enquire" data-pick="Construction services">{t.con_btn}</a></p>
        </section>

        <section className="why tint" id="why">
          <div className="wrap why-grid">
            <h2>{t.why_h}</h2>
            <dl>{[1, 2, 3, 4].map((i) => <div key={i}><dt>{t[`why${i}_h`]}</dt><dd>{t[`why${i}_p`]}</dd></div>)}</dl>
          </div>
        </section>

        <section className="enquire" id="enquire">
          <div className="wrap enquire-grid">
            <div className="enquire-copy">
              <h2>{t.cta_details}</h2>
              <p>{t.form_sub}</p>
              <p className="big-tel"><a href={tel}>{site.phoneDisplay}</a></p>
              <a className="btn btn-wa" href={wa} {...ext}>{t.btn_chat}</a>
            </div>
            <div className="sheet">
              <noscript><p className="err">{t.noscript}</p></noscript>
              <LeadForm code={code} t={t} wa={wa} />
            </div>
          </div>
        </section>

        <section className="faq" id="faq">
          <div className="wrap faq-grid">
            <h2>{t.faq_h}</h2>
            <div>{[1, 2, 3, 4].map((i) => <details key={i}><summary>{t[`faq${i}_q`]}</summary><p>{t[`faq${i}_a`]}</p></details>)}</div>
          </div>
        </section>

        <section className="contact" id="contact">
          <div className="wrap contact-grid">
            <div>
              <h2>{t.talk_h}</h2>
              <p>{t.talk_sub}</p>
              <a className="btn btn-wa" href={wa} {...ext}>{t.btn_chat}</a>
            </div>
            <dl>
              <div><dt>{t.call}</dt><dd><a href={tel}>{site.phoneDisplay}</a></dd></div>
              <div><dt>Instagram</dt><dd><a href={instagramUrl} {...ext}>@{site.instagramHandle}</a></dd></div>
              <div className="wide"><dt>{t.addr_h}</dt><dd>{t.addr1}</dd><dd>{t.addr2}</dd></div>
              {real && demo.rera && <div><dt>{t.rera_h}</dt><dd>{demo.rera}</dd></div>}
            </dl>
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap">
          <img src="/assets/logo-light.svg" alt={site.name} width="190" height="42" />
          <p>{t.foot_tag}<br />{t.addr1}<br />{t.addr2}</p>
          <p>
            © {new Date().getFullYear()} {site.name}. <a href="/privacy/">{t.foot_privacy}</a>
            {dev && <><br />{t.foot_dev} {site.developerUrl ? <a href={site.developerUrl} target="_blank" rel="noopener noreferrer author">{dev}</a> : dev}</>}
          </p>
        </div>
      </footer>

      <nav className="float" aria-label={t.contact_h}>
        <a className="float-call" href={tel}>{t.call}</a>
        <a className="float-wa" href={wa} {...ext} aria-label={t.btn_chat}>
          <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path fill="currentColor" d="M16 3.5A12.4 12.4 0 0 0 5.4 22.2L3.6 28.5l6.500-1.700A12.400 12.400 0 1 0 16 3.500zm6.300 17.200c-.3.800-1.600 1.500-2.200 1.600-.6.100-1.300.100-2.100-.1-.5-.2-1.200-.4-2-.8-3.500-1.500-5.700-5-5.900-5.200-.2-.2-1.400-1.900-1.400-3.600s.9-2.500 1.200-2.900c.3-.3.700-.4.900-.4h.7c.2 0 .5-.1.800.6l1 2.500c.1.200.1.400 0 .6l-.4.600-.5.600c-.2.200-.3.400-.1.700.2.300.8 1.300 1.700 2.100 1.200 1 2.200 1.400 2.500 1.500.3.200.5.100.7-.1l1-1.200c.2-.3.400-.2.700-.1l2.200 1.100c.3.100.5.200.5.400.1.100.1.800-.2 1.600z" /></svg>
        </a>
      </nav>
    </>
  );
}
