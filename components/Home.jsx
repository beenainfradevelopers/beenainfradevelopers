import { Emi, Finder, LeadForm, PageBehaviour } from "./Client";
import { demo, instagramUrl, jsonLd, LANGS, locales, site, tel, waLink } from "../lib/site";

const ext = { target: "_blank", rel: "noopener noreferrer" };
const mapUrl = (address) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

// Line drawings stand in where no photo of that property type exists yet.
const DRAWINGS = {
  plot: "M6 50 34 36l40 8-30 18ZM34 36V16l16 5-16 6M20 43l40 9",
  villa: "M8 60h64M14 60V32l26-20 26 20v28M34 60V44h12v16M20 38h8v8h-8zM52 38h8v8h-8z",
  gala: "M6 60h68M10 60V28l20-10v10l20-10v10l20-10v42M18 60V44h18v16M18 49h18M18 54h18M46 42h16v8H46z"
};

export default function Home({ code }) {
  const t = locales[code];
  const wa = waLink(t);
  // Sample address, RERA and prices are never shown to visitors.
  const real = !demo.isSample;
  const dev = site.developerName.trim();
  const offers = [
    { id: "rooms", cat: "home", h: t.row_rooms_h, p: t.row_rooms_p, img: "kitchen", asks: [["1 RK", "1 RK chawl room"], ["1 BHK", "1 BHK chawl room"]], price: "rk" },
    { id: "flats", cat: "home", h: t.row_flats_h, p: t.row_flats_p, img: "flat", asks: [["", "Flat"]], price: "flat" },
    { id: "villas", cat: "home", h: t.row_villas_h, p: t.row_villas_p, draw: "villa", asks: [["", "Villa"]], price: "villa" },
    { id: "plots", cat: "land", h: t.row_plots_h, p: t.row_plots_p, draw: "plot", asks: [["", "Villa plot (land)"]], price: "plot" },
    { id: "galas", cat: "com", h: t.row_galas_h, p: t.row_galas_p, draw: "gala", asks: [["", "Commercial gala"]], price: "gala" }
  ];
  const photos = [
    ["bath", t.alt_bath, t.cap_wash], ["lane", t.alt_lane2, t.cap_rowrooms]
  ];
  const nav = [["#properties", t.nav_props], ["#emi", t.nav_emi], ["#gallery", t.nav_gallery], ["#construction", t.nav_build], ["#locations", t.nav_loc]];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(code) }} />
      <PageBehaviour />
      <a className="skip" href="#main">{t.skip}</a>

      <header className="head">
        <div className="wrap bar">
          <a href="#main" className="brand" aria-label={t.brand_label}><img src="/assets/logo.svg" alt={site.name} width="220" height="48" /></a>
          <nav className="nav" aria-label={t.nav_label}>{nav.map(([href, label]) => <a key={href} href={href}>{label}</a>)}</nav>
          <nav className="lang" aria-label={t.lang_label}>
            {LANGS.map((l) => (
              <a key={l.code} href={l.path} lang={l.code} hrefLang={l.code} data-lang={l.code} aria-current={l.code === code ? "true" : undefined}>{l.label}</a>
            ))}
          </nav>
          <a className="btn btn-navy head-call" href={tel}>{site.phoneDisplay}</a>
        </div>
        <nav className="subnav" aria-label={t.nav_label}>{nav.map(([href, label]) => <a key={href} href={href}>{label}</a>)}</nav>
      </header>

      <main id="main">
        <section className="hero">
          <div className="wrap hero-grid">
            <div className="hero-copy">
              <h1 dangerouslySetInnerHTML={{ __html: t.hero_h1_html }} />
              <p className="hero-offer"><strong>{t.deal_down}</strong> {t.deal_down_l}</p>
              <ul className="chips">{["station", "emi", "visit"].map((k) => <li key={k}>{t[`offer_${k}`]}</li>)}</ul>
              <div className="actions">
                <a className="btn btn-gold" href="#enquire">{t.visit_btn}</a>
                <a className="btn btn-ghost" href={wa} {...ext}>{t.btn_chat}</a>
              </div>
            </div>
            <div className="hero-photos">
              <img src="/assets/img/room.jpg" alt={t.alt_room} width="474" height="850" fetchPriority="high" />
              <figure>
                <img src="/assets/img/flat.jpg" alt={t.alt_flat} width="530" height="942" />
                <figcaption>{t.hero_cap}</figcaption>
              </figure>
            </div>
          </div>
          <div className="wrap"><Finder t={t} /></div>
        </section>

        <section className="props" id="properties">
          <div className="wrap">
            <div className="sec-head"><h2>{t.props_h}</h2><p>{t.off_sub}</p></div>
            <fieldset className="filters">
              <legend className="vh">{t.tiles_label}</legend>
              {[["all", t.f_all], ["home", t.f_home], ["land", t.f_land], ["com", t.f_com]].map(([v, label]) => (
                <label key={v}><input type="radio" name="filter" value={v} defaultChecked={v === "all"} />{label}</label>
              ))}
            </fieldset>
            <div className="cards">
              {offers.map((o) => (
                <article key={o.id} className={o.img ? "card" : "card card-slim"} data-cat={o.cat}>
                  <div className="media">
                    {o.img
                      ? <img src={`/assets/img/${o.img}.jpg`} alt={o.h} width="530" height="942" loading="lazy" />
                      : <><svg viewBox="0 0 80 72" aria-hidden="true"><path d={DRAWINGS[o.draw]} /></svg><span>{t.photo_req}</span></>}
                  </div>
                  <div className="card-body">
                    <h3>{o.h}</h3>
                    <p className="place">{t.foot_loc}</p>
                    <p>{o.p}</p>
                    <p className="price">{real && demo.prices[o.price] ? `${t.price_from} ${demo.prices[o.price]}` : t.price_req}</p>
                    <div className="asks">
                      {o.asks.map(([label, v]) => <a key={v} className="btn btn-line" href="#sheet" data-pick={v}>{t.ask}{label && `: ${label}`}</a>)}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="deal" aria-labelledby="deal-h">
          <div className="wrap deal-grid">
            <h2 id="deal-h">{t.offer_h}</h2>
            <div>
              <ul className="chips"><li>{t.offer_types}</li></ul>
              <p>{t.offer_terms}</p>
              <a className="btn btn-navy" href={wa} {...ext}>{t.btn_chat}</a>
            </div>
          </div>
        </section>

        <section id="emi">
          <div className="wrap">
            <div className="sec-head"><h2>{t.emi_h}</h2><p>{t.emi_p}</p></div>
            <Emi t={t} wa={wa} />
          </div>
        </section>

        <section className="grey" id="gallery">
          <div className="wrap">
            <div className="sec-head"><h2>{t.show_h}</h2><p>{t.show_sub}</p></div>
            <div className="films">
              {[["beena-showcase", "poster", t.vid1_cap], ["beena-flats", "poster-flats", t.vid2_cap]].map(([file, poster, cap]) => (
                <figure key={file}>
                  <video controls playsInline preload="metadata" poster={`/assets/video/${poster}.jpg`}>
                    <source src={`/assets/video/${file}.mp4`} type="video/mp4" />{t.video_fallback}
                  </video>
                  <figcaption>{cap}</figcaption>
                </figure>
              ))}
            </div>
            <div className="shots">
              {photos.map(([f, alt, cap]) => (
                <figure key={f}><img src={`/assets/img/${f}.jpg`} alt={alt} width="474" height="850" loading="lazy" /><figcaption>{cap}</figcaption></figure>
              ))}
            </div>
          </div>
        </section>

        <section className="build" id="construction">
          <div className="wrap">
            <div className="sec-head"><h2>{t.con_h}</h2><p>{t.con_sub}</p></div>
            <ol className="steps">
              {[1, 2, 3, 4].map((i) => <li key={i}><h3>{t[`st${i}_h`]}</h3><p>{t[`st${i}_p`]}</p></li>)}
            </ol>
            <a className="btn btn-gold" href="#enquire" data-pick="Construction services">{t.con_btn}</a>
          </div>
        </section>

        <section>
          <div className="wrap two">
            <div>
              <h2>{t.why_h}</h2>
              <dl className="why">{[1, 2, 3, 4].map((i) => <div key={i}><dt>{t[`why${i}_h`]}</dt><dd>{t[`why${i}_p`]}</dd></div>)}</dl>
            </div>
            <div className="check">
              <h2>{t.check_h}</h2>
              <p>{t.check_p}</p>
              <ol>{[1, 2, 3].map((i) => <li key={i}><strong>{t[`c${i}_h`]}</strong><span>{t[`c${i}_p`]}</span></li>)}</ol>
              <a className="btn btn-line" href="https://maharera.maharashtra.gov.in/" {...ext}>{t.rera_link}</a>
              {real && demo.rera && <p>{t.rera_h}: {demo.rera}</p>}
            </div>
          </div>
        </section>

        <section className="grey" id="locations">
          <div className="wrap">
            <div className="sec-head"><h2>{t.loc_h}</h2></div>
            <div className="places">
              {["addr1", "addr2"].map((k) => (
                <article key={k}>
                  <address>{t[k]}</address>
                  <a className="btn btn-line" href={mapUrl(locales.en[k])} {...ext}>{t.map_btn}</a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="enquire" id="enquire">
          <div className="wrap two">
            <div className="enquire-copy">
              <h2>{t.cta_details}</h2>
              <p>{t.form_sub}</p>
              <a className="big-tel" href={tel}>{site.phoneDisplay}</a>
              <a className="btn btn-wa" href={wa} {...ext}>{t.btn_chat}</a>
              <p>Instagram: <a href={instagramUrl} {...ext}>@{site.instagramHandle}</a></p>
            </div>
            <div className="sheet" id="sheet">
              <noscript><p className="err">{t.noscript}</p></noscript>
              <LeadForm code={code} t={t} wa={wa} />
            </div>
          </div>
        </section>

        <section id="faq">
          <div className="wrap faq">
            <h2>{t.faq_h}</h2>
            {[1, 2, 3, 4].map((i) => <details key={i}><summary>{t[`faq${i}_q`]}</summary><p>{t[`faq${i}_a`]}</p></details>)}
          </div>
        </section>
      </main>

      <footer className="foot">
        <div className="wrap foot-grid">
          <div><img src="/assets/logo-light.svg" alt={site.name} width="190" height="42" /><p>{t.foot_tag}</p></div>
          <address>{t.addr1}<br /><br />{t.addr2}</address>
          <nav aria-label={t.contact_h}>
            {nav.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <p>
            <a href={tel}>{site.phoneDisplay}</a><br />
            © {new Date().getFullYear()} {site.name}<br />
            <a href="/privacy/">{t.foot_privacy}</a>
            {dev && <><br />{t.foot_dev} {site.developerUrl ? <a href={site.developerUrl} target="_blank" rel="noopener noreferrer author">{dev}</a> : dev}</>}
          </p>
        </div>
      </footer>

      <nav className="float" aria-label={t.contact_h}>
        <a className="float-call" href={tel}>{t.call}</a>
        <a className="float-wa" href={wa} {...ext} aria-label={t.btn_chat}>
          <svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3.2 3.1Z" /><path d="M9 8.5c-.3 3 3.5 6.8 6.5 6.5l1-1.6-2.3-1.1-.9 1c-1.3-.5-2.5-1.7-3-3l1-.9-1.1-2.3Z" />
          </svg>
        </a>
      </nav>
    </>
  );
}
