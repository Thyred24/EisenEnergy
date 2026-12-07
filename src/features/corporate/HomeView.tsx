"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { Link, useI18n } from "@/i18n/client";
import { HeroVisual } from "@/components/HeroVisual";
import { Icon, type IconName } from "@/components/Icon";
import { getSolutions } from "@/content/solutions";
import { getArticles } from "@/content/articles";
import { ProductCard } from "@/features/shop/ProductCard";
import type { CatalogProduct } from "@/lib/services/catalog";

const solutionIcon: Record<string, IconName> = { storage: "storage", mobility: "mobility", shield: "shield", factory: "factory" };
const d = (ms: number) => ({ ["--reveal-delay" as string]: `${ms}ms` }) as CSSProperties;

/**
 * Hero düzen koruyucusu. Asıl yerleşim CSS kapsayıcı sorgusuyla (container query)
 * hero'nun kendi genişliğine göre değişir; bu gözlemci ek olarak içeriğin GERÇEKTEN
 * dikey yerleşime geçtiği durumları (ör. tarayıcı yakınlaştırması, büyük yazı tipi)
 * yakalar ve data-stacked ile animasyonlu görseli kapatır (yalnızca sayfa arka planı kalır).
 */
function useHeroStackGuard() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const hero = ref.current;
    const grid = hero?.querySelector<HTMLElement>(".hero-grid");
    const copy = hero?.querySelector<HTMLElement>(".hero-copy");
    if (!hero || !grid || !copy || !("ResizeObserver" in window)) return;
    const check = () => {
      const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length;
      // Tek sütun ya da metin sütunu kapsayıcının neredeyse tamamını kaplıyorsa: dikey yerleşim
      const stacked = cols < 2 || copy.getBoundingClientRect().width > grid.getBoundingClientRect().width * 0.8;
      hero.dataset.stacked = stacked ? "true" : "false";
    };
    const ro = new ResizeObserver(check);
    ro.observe(grid);
    check();
    return () => ro.disconnect();
  }, []);
  return ref;
}

export function HomeView({ featured }: { featured: CatalogProduct[] }) {
  const { m, locale, date, fmt } = useI18n();
  const t = m.home;
  const heroRef = useHeroStackGuard();
  const solutions = getSolutions(locale);
  const articles = getArticles(locale).slice(0, 3);
  const principleIcons: IconName[] = ["chip", "gauge", "shield"];

  return (
    <>
      {/* ── Açılış ── */}
      <section className="hero" ref={heroRef}>
        <div className="container hero-shell">
          <div className="hero-grid">
            <div className="hero-copy hero-load">
              <span className="eyebrow" lang="en">Advanced Lithium Energy</span>
              <h1 className="display" style={{ ["--hero-fit" as string]: Math.max(...`${t.heroTitleA} ${t.heroTitleB} ${t.heroTitleC}`.split(/\s+/).map((w) => w.length)) } as CSSProperties}>
                <span className="metal">{t.heroTitleA}</span> <span className="accent">{t.heroTitleB}</span> <span className="metal">{t.heroTitleC}</span>
              </h1>
              <p className="lead">{t.heroLead}</p>
              <div className="hero-actions">
                <Link href="/proje-olustur" className="btn btn--primary btn--lg"><Icon name="sparkle" /> {t.heroCta}</Link>
                <Link href="/urunler" className="btn btn--ghost btn--lg">{t.heroCta2} <Icon name="arrowRight" /></Link>
              </div>
              <ul className="hero-points">
                {t.points.map((p) => <li key={p}><Icon name="check" /> {p}</li>)}
              </ul>
            </div>
            <div className="hero-visual"><HeroVisual /></div>
          </div>
        </div>
      </section>

      {/* ── Odak alanları ── */}
      <section className="section" aria-labelledby="odak">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="eyebrow">{t.focusEyebrow}</span>
              <h2 id="odak" className="h2">{t.focusTitle}</h2>
            </div>
            <p className="muted">{t.focusLead}</p>
          </div>
          <div className="grid-4">
            {solutions.map((s, i) => (
              <article key={s.slug} className="card card--pad card--hover card--scan" data-reveal style={d(i * 70)}>
                <div className="sector">
                  <span className="sector-index">0{i + 1}</span>
                  <span className="icon-badge"><Icon name={solutionIcon[s.icon]} /></span>
                  <h3>{s.name}</h3>
                  <p>{s.lead}</p>
                  <Link href={`/cozumler/${s.slug}`} className="link-arrow">{m.common.details} <Icon name="arrowRight" /><span className="sr-only">: {s.name}</span></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Proje oluşturucu ── */}
      <section className="section section--panel" aria-labelledby="builder-title">
        <div className="container builder-teaser">
          <div data-reveal>
            <span className="eyebrow">{t.builderEyebrow}</span>
            <h2 id="builder-title" className="h2" style={{ marginTop: 14 }}>{t.builderTitle}</h2>
            <p className="lead" style={{ marginTop: 16 }}>{t.builderLead}</p>
            <ol className="steps-list" style={{ marginTop: 28 }}>
              {t.steps.map(([a, b]) => <li key={a}><div><strong>{a}</strong><span>{b}</span></div></li>)}
            </ol>
            <Link href="/proje-olustur" className="btn btn--primary btn--lg" style={{ marginTop: 20 }}>{t.builderCta} <Icon name="arrowRight" /></Link>
          </div>
          <div className="mock-result" data-reveal style={d(120)} aria-label={t.mockAria}>
            <div className="row row--between">
              <span className="badge badge--green"><span className="dot dot--pulse" /> {t.mockBadge}</span>
              <span className="mono" style={{ fontSize: ".72rem", color: "var(--text-mute)" }}>{t.mockLabel}</span>
            </div>
            <h3 className="h3" style={{ marginTop: 14 }}>{t.mockTitle}</h3>
            <div className="kv">
              <div><small>{t.mockTech}</small><b>LFP</b></div>
              <div><small>{t.mockVolt}</small><b>12 V</b></div>
              <div><small>{t.mockCap}</small><b>{t.mockRange}</b></div>
            </div>
            <div className="stack-sm">
              {t.mockBars.map((label, i) => {
                const v = [100, 100, 60][i];
                return (
                  <div key={label}>
                    <div className="row row--between" style={{ fontSize: ".8rem", color: "var(--text-dim)", marginBottom: 6 }}><span>{label}</span><span className="mono">{v}%</span></div>
                    <div className="bar"><i style={{ width: `${v}%` }} /></div>
                  </div>
                );
              })}
            </div>
            <div className="notice notice--plain" style={{ marginTop: 18, fontSize: ".82rem" }}><Icon name="info" /><span>{t.mockNote}</span></div>
          </div>
        </div>
      </section>

      {/* ── Ürünler ── */}
      <section className="section" aria-labelledby="urunler-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="eyebrow">{t.productsEyebrow}</span>
              <h2 id="urunler-title" className="h2">{t.productsTitle}</h2>
            </div>
            <Link href="/urunler" className="link-arrow">{t.allProducts} <Icon name="arrowRight" /></Link>
          </div>
          <div className="product-grid">
            {featured.map((p, i) => <ProductCard key={p.id} product={p} delay={i * 70} />)}
          </div>
        </div>
      </section>

      {/* ── Süreç (açık yüzey) ── */}
      <section className="section section--light" aria-labelledby="surec-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="eyebrow">{t.processEyebrow}</span>
              <h2 id="surec-title" className="h2">{t.processTitle}</h2>
            </div>
            <p className="muted">{t.processLead}</p>
          </div>
          <div className="process">
            {t.process.map(([a, b], i) => (
              <div key={a} className="process-step" data-reveal style={d(i * 60)}>
                <h3>{a}</h3>
                <p>{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── İlkeler ── */}
      <section className="section" aria-labelledby="ilkeler-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="eyebrow">{t.principlesEyebrow}</span>
              <h2 id="ilkeler-title" className="h2">{t.principlesTitle}</h2>
            </div>
          </div>
          <div className="grid-3">
            {t.principles.map(([a, b], i) => (
              <article key={a} className="card card--pad" data-reveal style={d(i * 80)}>
                <span className="icon-badge"><Icon name={principleIcons[i]} /></span>
                <h3 className="h3" style={{ margin: "18px 0 8px" }}>{a}</h3>
                <p className="muted" style={{ fontSize: ".95rem" }}>{b}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bilgi merkezi ── */}
      <section className="section section--tight" aria-labelledby="bilgi-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="eyebrow">{t.knowledgeEyebrow}</span>
              <h2 id="bilgi-title" className="h2">{t.knowledgeTitle}</h2>
            </div>
            <Link href="/bilgi-merkezi" className="link-arrow">{t.allContent} <Icon name="arrowRight" /></Link>
          </div>
          <div className="grid-3">
            {articles.map((a, i) => (
              <article key={a.slug} className="card card--pad card--hover article-card" data-reveal style={d(i * 70)}>
                <div className="meta"><span className="badge">{m.common.articleCategory[a.category]}</span><span>{fmt(m.common.readMinutes, { n: a.readingMinutes })}</span></div>
                <h3><Link href={`/bilgi-merkezi/${a.slug}`}>{a.title}</Link></h3>
                <p className="muted" style={{ fontSize: ".93rem" }}>{a.excerpt}</p>
                <div className="meta" style={{ marginTop: "auto" }}><time dateTime={a.publishedAt}>{date(a.publishedAt)}</time></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Çağrı ── */}
      <section className="section">
        <div className="container">
          <div className="cta-band" data-reveal>
            <div>
              <span className="eyebrow">{t.ctaEyebrow}</span>
              <h2 className="h2" style={{ marginTop: 14 }}>{t.ctaTitle}</h2>
              <p className="lead" style={{ marginTop: 12 }}>{t.ctaLead}</p>
            </div>
            <div className="row">
              <Link href="/proje-olustur" className="btn btn--primary btn--lg">{t.ctaPrimary}</Link>
              <Link href="/iletisim" className="btn btn--ghost btn--lg">{t.ctaSecondary}</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
