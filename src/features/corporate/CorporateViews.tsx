"use client";
import type { CSSProperties } from "react";
import { Link, useI18n } from "@/i18n/client";
import { PageHero, Pending } from "@/components/PageHero";
import { Icon, type IconName } from "@/components/Icon";
import { getSolutions, type Solution } from "@/content/solutions";
import { getFaq, type FaqGroup } from "@/content/faq";
import { getArticles, type Article } from "@/content/articles";
import type { LegalPage } from "@/content/legal";
import { certificates, references } from "@/content/certificates";
import { ProductCard } from "@/features/shop/ProductCard";
import type { CatalogProduct } from "@/lib/services/catalog";
import { siteConfig } from "@/lib/config";

const d = (ms: number) => ({ ["--reveal-delay" as string]: `${ms}ms` }) as CSSProperties;
const solutionIcon: Record<string, IconName> = { storage: "storage", mobility: "mobility", shield: "shield", factory: "factory" };

function CtaBand({ title, text }: { title?: string; text?: string }) {
  const { m } = useI18n();
  return (
    <section className="section section--tight">
      <div className="container">
        <div className="cta-band" data-reveal>
          <div>
            <h2 className="h2">{title ?? m.pages.ctaTitle}</h2>
            <p className="lead" style={{ marginTop: 12 }}>{text ?? m.pages.ctaText}</p>
          </div>
          <div className="row">
            <Link href="/proje-olustur" className="btn btn--primary btn--lg">{m.pages.ctaBuild}</Link>
            <Link href="/iletisim" className="btn btn--ghost btn--lg">{m.pages.ctaContact}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Hakkımızda ─────────────────────────────────────────── */
export function AboutView() {
  const { m, locale } = useI18n();
  const t = m.pages.about;
  const valueIcons: IconName[] = ["layers", "shield", "message"];
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={<><span className="metal">{t.titleA}</span> <span className="accent">{t.titleB}</span></>} crumbs={[{ label: t.eyebrow }]} lead={t.lead}>
        <div style={{ marginTop: 20 }}><Pending>{t.pending}</Pending></div>
      </PageHero>
      <section className="section section--tight">
        <div className="container grid-2" style={{ alignItems: "center" }}>
          <div className="stack" data-reveal>
            <span className="eyebrow">{t.visionEyebrow}</span>
            <h2 className="h2">{t.visionTitle}</h2>
            <p className="muted">{t.vision1}</p>
            <p className="muted">{t.vision2}</p>
          </div>
          <div className="card card--pad" data-reveal style={d(100)}>
            <img src="/brand/eisen-lockup.webp" alt={t.logoAlt} width={900} height={752} style={{ width: "70%", margin: "0 auto" }} />
          </div>
        </div>
      </section>
      <section className="section section--light">
        <div className="container">
          <div className="section-head" data-reveal><div><span className="eyebrow">{t.focusEyebrow}</span><h2 className="h2">{t.focusTitle}</h2></div></div>
          <div className="grid-4">
            {getSolutions(locale).map((s, i) => (
              <Link key={s.slug} href={`/cozumler/${s.slug}`} className="card card--pad card--hover" data-reveal style={d(i * 60)}>
                <span className="icon-badge"><Icon name={solutionIcon[s.icon]} /></span>
                <h3 className="h3" style={{ margin: "16px 0 8px" }}>{s.name}</h3>
                <p className="muted" style={{ fontSize: ".92rem" }}>{s.lead}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container grid-3">
          {t.values.map(([a, b], k) => (
            <div key={a} className="card card--pad" data-reveal style={d(k * 70)}>
              <span className="icon-badge"><Icon name={valueIcons[k]} /></span>
              <h3 className="h3" style={{ margin: "16px 0 8px" }}>{a}</h3>
              <p className="muted">{b}</p>
            </div>
          ))}
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ── Üretim ve kalite ───────────────────────────────────── */
export function QualityView() {
  const { m } = useI18n();
  const t = m.pages.quality;
  const icons: IconName[] = ["doc", "chip", "layers", "wrench", "gauge", "box"];
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={<><span className="metal">{t.titleA}</span> <span className="accent">{t.titleB}</span></>} crumbs={[{ label: m.nav.quality }]} lead={t.lead}>
        <div className="notice notice--amber" style={{ marginTop: 24, maxWidth: 720 }}>
          <Icon name="info" />
          <span><strong>{t.noticeTitle}</strong> {t.notice}</span>
        </div>
      </PageHero>
      <section className="section section--tight">
        <div className="container grid-3">
          {t.stages.map(([a, b], k) => (
            <article key={a} className="card card--pad card--hover" data-reveal style={d(k * 60)}>
              <div className="row row--between"><span className="icon-badge"><Icon name={icons[k]} /></span><span className="mono" style={{ color: "var(--text-mute)", fontSize: ".75rem" }}>0{k + 1}</span></div>
              <h3 className="h3" style={{ margin: "16px 0 8px" }}>{a}</h3>
              <p className="muted" style={{ fontSize: ".94rem" }}>{b}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="section section--light">
        <div className="container grid-2">
          <div data-reveal>
            <span className="eyebrow">{t.pendingEyebrow}</span>
            <h2 className="h2" style={{ marginTop: 14 }}>{t.pendingTitle}</h2>
            <p className="muted" style={{ marginTop: 12 }}>{t.pendingLead}</p>
          </div>
          <ul className="card card--pad ul-check" data-reveal style={d(100)}>
            {t.pendingItems.map((x) => (
              <li key={x}><Icon name="check" /><span style={{ color: "var(--ink)" }}>{x} <Pending>{m.common.pendingShort}</Pending></span></li>
            ))}
          </ul>
        </div>
      </section>
      <CtaBand />
    </>
  );
}

/* ── Sertifikalar ───────────────────────────────────────── */
export function CertificatesView() {
  const { m, fmt } = useI18n();
  const t = m.pages.certs;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} crumbs={[{ label: t.title }]} lead={t.lead} />
      <section className="section section--tight"><div className="container stack-lg">
        {certificates.length > 0 && (
          <div className="grid-3">{certificates.map((c) => (
            <article key={c.name} className="card card--pad"><span className="icon-badge"><Icon name="shield" /></span><h3 className="h3" style={{ margin: "14px 0 6px" }}>{c.name}</h3><p className="muted">{c.issuer} · {c.scope}</p>{c.validUntil && <p className="mono" style={{ fontSize: ".8rem" }}>{fmt(t.validUntil, { d: c.validUntil })}</p>}</article>
          ))}</div>
        )}
        {references.length > 0 && (
          <div className="grid-3">{references.map((r) => (
            <article key={r.name} className="card card--pad"><h3 className="h3">{r.name}</h3><p className="muted">{r.sector}</p><p style={{ marginTop: 8 }}>{r.summary}</p></article>
          ))}</div>
        )}
      </div></section>
    </>
  );
}

/* ── Çözümler ───────────────────────────────────────────── */
export function SolutionsView() {
  const { m, locale } = useI18n();
  const t = m.pages.solutions;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={<><span className="metal">{t.titleA}</span> <span className="accent">{t.titleB}</span> <span className="metal">{t.titleC}</span></>} crumbs={[{ label: m.nav.solutions }]} lead={t.lead} />
      <section className="section section--tight">
        <div className="container grid-2">
          {getSolutions(locale).map((s, i) => (
            <article key={s.slug} className="card card--pad card--hover card--scan" data-reveal style={d(i * 70)}>
              <div className="row" style={{ alignItems: "flex-start", gap: 18, flexWrap: "nowrap" }}>
                <span className="icon-badge"><Icon name={solutionIcon[s.icon]} /></span>
                <div className="stack-sm">
                  <h2 className="h3">{s.name}</h2>
                  <p className="muted">{s.lead}</p>
                  <div className="product-meta" style={{ marginTop: 12 }}>{s.applications.slice(0, 3).map((a) => <span key={a}>{a}</span>)}</div>
                  <div style={{ marginTop: 16 }}><Link href={`/cozumler/${s.slug}`} className="link-arrow">{m.common.more} <Icon name="arrowRight" /><span className="sr-only">: {s.name}</span></Link></div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <CtaBand title={t.ctaTitle} text={t.ctaText} />
    </>
  );
}

export function SolutionDetailView({ solution: s, products }: { solution: Solution; products: CatalogProduct[] }) {
  const { m, fmt } = useI18n();
  const t = m.pages.solutions;
  return (
    <>
      <PageHero eyebrow={s.name} title={<span className="metal">{s.lead}</span>} crumbs={[{ href: "/cozumler", label: m.nav.solutions }, { label: s.name }]} lead={s.intro}>
        <div className="hero-actions">
          <Link href={`/proje-olustur?alan=${s.builderUseCase}`} className="btn btn--primary btn--lg"><Icon name="sparkle" /> {t.buildFor}</Link>
          <Link href={`/urunler?kategori=${s.productCategory}`} className="btn btn--ghost btn--lg">{t.related}</Link>
        </div>
      </PageHero>
      <section className="section section--tight">
        <div className="container grid-3">
          {s.priorities.map((p, i) => (
            <article key={p.title} className="card card--pad" data-reveal style={d(i * 70)}>
              <span className="mono" style={{ color: "var(--green)", fontSize: ".75rem" }}>0{i + 1}</span>
              <h3 className="h3" style={{ margin: "10px 0 8px" }}>{p.title}</h3>
              <p className="muted" style={{ fontSize: ".94rem" }}>{p.text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="section section--light">
        <div className="container grid-2">
          <div data-reveal>
            <span className="eyebrow">{t.appsEyebrow}</span>
            <h2 className="h2" style={{ marginTop: 14 }}>{t.appsTitle}</h2>
            <ul className="ul-check" style={{ marginTop: 20 }}>
              {s.applications.map((a) => <li key={a}><Icon name="check" /><span style={{ color: "var(--ink)" }}>{a}</span></li>)}
            </ul>
          </div>
          <div className="card card--pad" data-reveal style={d(100)}>
            <span className="eyebrow">{t.prepEyebrow}</span>
            <h3 className="h3" style={{ margin: "12px 0 14px" }}>{t.prepTitle}</h3>
            <ol style={{ paddingLeft: 20, display: "grid", gap: 10, color: "var(--ink-dim)" }}>{s.questions.map((q) => <li key={q}>{q}</li>)}</ol>
            <Link href={`/proje-olustur?alan=${s.builderUseCase}`} className="btn btn--dark" style={{ marginTop: 20 }}>{t.prepCta} <Icon name="arrowRight" /></Link>
          </div>
        </div>
      </section>
      {products.length > 0 && (
        <section className="section section--tight">
          <div className="container">
            <div className="section-head"><div><span className="eyebrow">{t.related}</span><h2 className="h2">{fmt(t.relatedTitle, { name: s.name })}</h2></div></div>
            <div className="product-grid">{products.map((p, i) => <ProductCard key={p.id} product={p} delay={i * 60} />)}</div>
          </div>
        </section>
      )}
      <CtaBand />
    </>
  );
}

/* ── SSS ────────────────────────────────────────────────── */
export function FaqView() {
  const { m, locale } = useI18n();
  const t = m.pages.faq;
  const faq = getFaq(locale);
  const groups = Array.from(new Set(faq.map((f) => f.group))) as FaqGroup[];
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} crumbs={[{ label: m.nav.faq }]} lead={t.lead} />
      <section className="section section--tight">
        <div className="container container--narrow stack-lg">
          {groups.map((g) => (
            <div key={g} data-reveal>
              <h2 className="eyebrow" style={{ marginBottom: 14 }}>{t.groups[g]}</h2>
              <div className="accordion">
                {faq.filter((f) => f.group === g).map((f) => (
                  <details key={f.q} className="acc-item">
                    <summary>{f.q}<Icon name="plus" /></summary>
                    <div className="acc-body">{f.a}</div>
                  </details>
                ))}
              </div>
            </div>
          ))}
          <div className="notice notice--plain"><Icon name="mail" /><span>{t.notFoundA} <Link href="/iletisim" className="accent">{t.notFoundB}</Link> {t.notFoundOr} <a className="accent" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.</span></div>
        </div>
      </section>
    </>
  );
}

/* ── Bilgi merkezi ──────────────────────────────────────── */
export function KnowledgeView() {
  const { m, locale, date, fmt } = useI18n();
  const t = m.pages.knowledge;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={<><span className="metal">{t.titleA}</span> <span className="accent">{t.titleB}</span></>} crumbs={[{ label: m.nav.knowledge }]} lead={t.lead} />
      <section className="section section--tight">
        <div className="container grid-3">
          {getArticles(locale).map((a, i) => (
            <article key={a.slug} className="card card--pad card--hover article-card" data-reveal style={d(i * 60)}>
              <div className="meta"><span className="badge">{m.common.articleCategory[a.category]}</span><span>{fmt(m.common.readMinutes, { n: a.readingMinutes })}</span>{a.reviewStatus === "draft" && <span className="badge badge--sample">{m.common.draft}</span>}</div>
              <h2 className="h3"><Link href={`/bilgi-merkezi/${a.slug}`}>{a.title}</Link></h2>
              <p className="muted" style={{ fontSize: ".93rem" }}>{a.excerpt}</p>
              <div className="meta" style={{ marginTop: "auto" }}><time dateTime={a.publishedAt}>{date(a.publishedAt)}</time></div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export function ArticleView({ article: a }: { article: Article }) {
  const { m, locale, date, fmt } = useI18n();
  const t = m.pages.knowledge;
  const others = getArticles(locale).filter((x) => x.slug !== a.slug).slice(0, 2);
  return (
    <>
      <PageHero eyebrow={m.common.articleCategory[a.category]} title={a.title} crumbs={[{ href: "/bilgi-merkezi", label: m.nav.knowledge }, { label: a.title }]} lead={a.excerpt}>
        <div className="row" style={{ marginTop: 18, fontSize: ".85rem", color: "var(--text-mute)" }}>
          <time dateTime={a.publishedAt}>{date(a.publishedAt)}</time><span>·</span><span>{fmt(m.common.readMinutes, { n: a.readingMinutes })}</span>
          {a.reviewStatus === "draft" && <span className="badge badge--sample">{t.draftBadge}</span>}
        </div>
      </PageHero>
      <section className="section section--light section--tight">
        <article className="container container--narrow prose">
          {a.body.map((b, i) => {
            if (b.type === "h") return <h2 key={i}>{b.text}</h2>;
            if (b.type === "ul") return <ul key={i}>{b.items.map((x) => <li key={x}>{x}</li>)}</ul>;
            if (b.type === "note") return <div key={i} className="note">{b.text}</div>;
            return <p key={i}>{b.text}</p>;
          })}
        </article>
      </section>
      <section className="section section--tight">
        <div className="container">
          <div className="section-head"><div><span className="eyebrow">{t.readMore}</span></div><Link href="/bilgi-merkezi" className="link-arrow">{m.home.allContent} <Icon name="arrowRight" /></Link></div>
          <div className="grid-2">{others.map((o) => (
            <article key={o.slug} className="card card--pad card--hover article-card"><div className="meta"><span className="badge">{m.common.articleCategory[o.category]}</span></div><h3><Link href={`/bilgi-merkezi/${o.slug}`}>{o.title}</Link></h3><p className="muted">{o.excerpt}</p></article>
          ))}</div>
        </div>
      </section>
    </>
  );
}

/* ── Yasal ──────────────────────────────────────────────── */
export function LegalView({ page }: { page: LegalPage }) {
  const { m, fmt } = useI18n();
  const t = m.pages.legal;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={page.title} crumbs={[{ label: page.title }]} lead={page.summary}>
        {!page.approved && (
          <div className="notice notice--amber" style={{ marginTop: 24, maxWidth: 760 }}>
            <Icon name="alert" />
            <span><strong>{t.draftTitle}</strong> {t.draftText}</span>
          </div>
        )}
      </PageHero>
      <section className="section section--light section--tight">
        <div className="container container--narrow">
          {page.sections.map((s, i) => (
            <div key={s.heading} className="legal-section">
              <h2 className="h3">{i + 1}. {s.heading}</h2>
              <div className="legal-placeholder">{fmt(t.placeholder, { g: s.guidance })}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
