import Link from "next/link";
import type { CSSProperties } from "react";
import { PageHero, Pending } from "@/components/PageHero";
import { Icon, type IconName } from "@/components/Icon";
import { solutions, type Solution } from "@/content/solutions";
import { faq } from "@/content/faq";
import { articles, type Article } from "@/content/articles";
import type { LegalPage } from "@/content/legal";
import { certificates, references } from "@/content/certificates";
import { ProductCard } from "@/features/shop/ProductCard";
import type { CatalogProduct } from "@/lib/services/catalog";
import { formatDate } from "@/lib/format";
import { siteConfig } from "@/lib/config";

const d = (ms: number) => ({ ["--reveal-delay" as string]: `${ms}ms` }) as CSSProperties;
const solutionIcon: Record<string, IconName> = { storage: "storage", mobility: "mobility", shield: "shield", factory: "factory" };

function CtaBand({ title = "Projenizi konuşalım.", text = "İhtiyacınızı anlatın; ön değerlendirmenizi birlikte oluşturalım." }: { title?: string; text?: string }) {
  return (
    <section className="section section--tight">
      <div className="container">
        <div className="cta-band" data-reveal>
          <div>
            <h2 className="h2">{title}</h2>
            <p className="lead" style={{ marginTop: 12 }}>{text}</p>
          </div>
          <div className="row">
            <Link href="/proje-olustur" className="btn btn--primary btn--lg">Proje oluştur</Link>
            <Link href="/iletisim" className="btn btn--ghost btn--lg">İletişim</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Hakkımızda ─────────────────────────────────────────── */
export function AboutView() {
  return (
    <>
      <PageHero eyebrow="Hakkımızda" title={<><span className="metal">Gelişmiş lityum enerji</span> <span className="accent">çözümleri.</span></>} crumbs={[{ label: "Hakkımızda" }]}
        lead="Eisen Energy; enerji depolama, mikromobilite, savunma ve endüstriyel uygulamalar için uygulamaya özel lityum batarya sistemleri geliştirmeyi hedefler.">
        <div style={{ marginTop: 20 }}><Pending>Onaylı şirket tanıtım metni bekleniyor</Pending></div>
      </PageHero>
      <section className="section section--tight">
        <div className="container grid-2" style={{ alignItems: "center" }}>
          <div className="stack" data-reveal>
            <span className="eyebrow">Vizyon</span>
            <h2 className="h2">Her uygulamaya doğru enerji mimarisi.</h2>
            <p className="muted">Bir batarya sistemi yalnızca hücrelerden oluşmaz: yönetim elektroniği, mekanik yapı, termal davranış ve kullanım senaryosu bir bütün olarak tasarlandığında güvenilir hâle gelir. Yaklaşımımız, ihtiyacı doğru anlamak ve çözümü bu bütünlük içinde kurmaktır.</p>
            <p className="muted">Şirket kuruluş hikâyesi, ekip ve tesis bilgileri onaylandığında bu bölümde yayımlanacaktır.</p>
          </div>
          <div className="card card--pad" data-reveal style={d(100)}>
            <img src="/brand/eisen-lockup.webp" alt="Eisen Energy logosu" width={900} height={752} style={{ width: "70%", margin: "0 auto" }} />
          </div>
        </div>
      </section>
      <section className="section section--light">
        <div className="container">
          <div className="section-head" data-reveal><div><span className="eyebrow">Odak alanları</span><h2 className="h2">Dört alanda uzmanlaşma.</h2></div></div>
          <div className="grid-4">
            {solutions.map((s, i) => (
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
          {([
            ["layers", "Bütüncül tasarım", "Hücre, BMS, mekanik ve termal tasarım birlikte ele alınır."],
            ["shield", "Güvenlik kültürü", "Koruma katmanları ve doğrulama adımları sürecin parçasıdır."],
            ["message", "Açık iletişim", "Ön değerlendirmeler varsayımlarıyla birlikte paylaşılır."],
          ] as [IconName, string, string][]).map(([i, t, x], k) => (
            <div key={t} className="card card--pad" data-reveal style={d(k * 70)}>
              <span className="icon-badge"><Icon name={i} /></span>
              <h3 className="h3" style={{ margin: "16px 0 8px" }}>{t}</h3>
              <p className="muted">{x}</p>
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
  const stages: [IconName, string, string][] = [
    ["doc", "Gereksinim analizi", "Uygulama, yük profili, çevre koşulları ve uyulması gereken şartnameler tanımlanır."],
    ["chip", "Hücre ve BMS seçimi", "Kimya, hücre formatı ve yönetim elektroniği gereksinimlere göre belirlenir."],
    ["layers", "Mekanik ve termal tasarım", "Paket yapısı, muhafaza, soğutma/ısıtma ve montaj detayları tasarlanır."],
    ["wrench", "Montaj", "Paket, onaylanan tasarım ve iş talimatlarına göre birleştirilir."],
    ["gauge", "Test ve doğrulama", "Elektriksel ve fonksiyonel kontroller ile sistem doğrulanır."],
    ["box", "Teslim ve destek", "Kurulum bilgilendirmesi ve satış sonrası iletişim sağlanır."],
  ];
  return (
    <>
      <PageHero eyebrow="Üretim ve kalite" title={<><span className="metal">Tasarımdan teslimata</span> <span className="accent">kontrollü süreç.</span></>} crumbs={[{ label: "Üretim ve Kalite" }]}
        lead="Bir batarya sisteminin güvenilirliği, her aşamanın tanımlı ve izlenebilir olmasına bağlıdır. Aşağıda süreç yaklaşımımızın çerçevesi yer alıyor.">
        <div className="notice notice--amber" style={{ marginTop: 24, maxWidth: 720 }}>
          <Icon name="info" />
          <span><strong>Bilgilendirme:</strong> Üretim kabiliyetleri, test altyapısı ve kalite belgeleri şirket tarafından doğrulandıktan sonra bu sayfada ayrıntılı olarak yayımlanacaktır.</span>
        </div>
      </PageHero>
      <section className="section section--tight">
        <div className="container grid-3">
          {stages.map(([i, t, x], k) => (
            <article key={t} className="card card--pad card--hover" data-reveal style={d(k * 60)}>
              <div className="row row--between"><span className="icon-badge"><Icon name={i} /></span><span className="mono" style={{ color: "var(--text-mute)", fontSize: ".75rem" }}>0{k + 1}</span></div>
              <h3 className="h3" style={{ margin: "16px 0 8px" }}>{t}</h3>
              <p className="muted" style={{ fontSize: ".94rem" }}>{x}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="section section--light">
        <div className="container grid-2">
          <div data-reveal>
            <span className="eyebrow">Doğrulanacak bilgiler</span>
            <h2 className="h2" style={{ marginTop: 14 }}>Yayın öncesi tamamlanacak başlıklar</h2>
            <p className="muted" style={{ marginTop: 12 }}>Aşağıdaki bilgiler yalnızca şirket tarafından doğrulandığında eklenir. Uydurma veya varsayıma dayalı kabiliyet bilgisi yayımlanmaz.</p>
          </div>
          <ul className="card card--pad ul-check" data-reveal style={d(100)}>
            {["Üretim tesisi ve kapasite bilgisi", "Test ekipmanları ve test prosedürleri", "Kalite yönetim sistemi ve belgeleri", "Ürün standartlarına uygunluk beyanları", "Garanti koşulları"].map((x) => (
              <li key={x}><Icon name="check" /><span style={{ color: "var(--ink)" }}>{x} <Pending>bekleniyor</Pending></span></li>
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
  return (
    <>
      <PageHero eyebrow="Güven" title="Sertifikalar ve referanslar" crumbs={[{ label: "Sertifikalar" }]} lead="Şirketimizce doğrulanmış belgeler ve yayın izni alınmış referanslar." />
      <section className="section section--tight"><div className="container stack-lg">
        {certificates.length > 0 && (
          <div className="grid-3">{certificates.map((c) => (
            <article key={c.name} className="card card--pad"><span className="icon-badge"><Icon name="shield" /></span><h3 className="h3" style={{ margin: "14px 0 6px" }}>{c.name}</h3><p className="muted">{c.issuer} · {c.scope}</p>{c.validUntil && <p className="mono" style={{ fontSize: ".8rem" }}>Geçerlilik: {c.validUntil}</p>}</article>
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
  return (
    <>
      <PageHero eyebrow="Kullanım alanları" title={<><span className="metal">Uygulamaya göre</span> <span className="accent">tasarlanan</span> <span className="metal">enerji.</span></>} crumbs={[{ label: "Çözümler" }]}
        lead="Batarya sistemi; çalışacağı ortamın sıcaklık, titreşim, güç ve güvenlik gereksinimlerine göre şekillenir. Uygulamanıza en yakın alanı seçin." />
      <section className="section section--tight">
        <div className="container grid-2">
          {solutions.map((s, i) => (
            <article key={s.slug} className="card card--pad card--hover card--scan" data-reveal style={d(i * 70)}>
              <div className="row" style={{ alignItems: "flex-start", gap: 18, flexWrap: "nowrap" }}>
                <span className="icon-badge"><Icon name={solutionIcon[s.icon]} /></span>
                <div className="stack-sm">
                  <h2 className="h3">{s.name}</h2>
                  <p className="muted">{s.lead}</p>
                  <div className="product-meta" style={{ marginTop: 12 }}>{s.applications.slice(0, 3).map((a) => <span key={a}>{a}</span>)}</div>
                  <div style={{ marginTop: 16 }}><Link href={`/cozumler/${s.slug}`} className="link-arrow">İncele <Icon name="arrowRight" /><span className="sr-only">: {s.name}</span></Link></div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <CtaBand title="Uygulamanız listede yok mu?" text="Özel gereksinimli projeler için ihtiyacınızı anlatın; birlikte değerlendirelim." />
    </>
  );
}

export function SolutionDetailView({ solution: s, products }: { solution: Solution; products: CatalogProduct[] }) {
  return (
    <>
      <PageHero eyebrow={s.name} title={<span className="metal">{s.lead}</span>} crumbs={[{ href: "/cozumler", label: "Çözümler" }, { label: s.name }]} lead={s.intro}>
        <div className="hero-actions">
          <Link href={`/proje-olustur?alan=${s.builderUseCase}`} className="btn btn--primary btn--lg"><Icon name="sparkle" /> Bu alan için proje oluştur</Link>
          <Link href={`/urunler?kategori=${s.productCategory}`} className="btn btn--ghost btn--lg">İlgili ürünler</Link>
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
            <span className="eyebrow">Uygulamalar</span>
            <h2 className="h2" style={{ marginTop: 14 }}>Tipik kullanım senaryoları</h2>
            <ul className="ul-check" style={{ marginTop: 20 }}>
              {s.applications.map((a) => <li key={a}><Icon name="check" /><span style={{ color: "var(--ink)" }}>{a}</span></li>)}
            </ul>
          </div>
          <div className="card card--pad" data-reveal style={d(100)}>
            <span className="eyebrow">Başlamadan önce</span>
            <h3 className="h3" style={{ margin: "12px 0 14px" }}>Hazırlamanız faydalı olacak bilgiler</h3>
            <ol style={{ paddingLeft: 20, display: "grid", gap: 10, color: "var(--ink-dim)" }}>{s.questions.map((q) => <li key={q}>{q}</li>)}</ol>
            <Link href={`/proje-olustur?alan=${s.builderUseCase}`} className="btn btn--dark" style={{ marginTop: 20 }}>Soruları oluşturucuda yanıtla <Icon name="arrowRight" /></Link>
          </div>
        </div>
      </section>
      {products.length > 0 && (
        <section className="section section--tight">
          <div className="container">
            <div className="section-head"><div><span className="eyebrow">İlgili ürünler</span><h2 className="h2">{s.name} ürünleri</h2></div></div>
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
  const groups = Array.from(new Set(faq.map((f) => f.group)));
  return (
    <>
      <PageHero eyebrow="Destek" title="Sıkça sorulan sorular" crumbs={[{ label: "SSS" }]} lead="Sipariş, proje oluşturucu ve teknik konularda en çok merak edilenler." />
      <section className="section section--tight">
        <div className="container container--narrow stack-lg">
          {groups.map((g) => (
            <div key={g} data-reveal>
              <h2 className="eyebrow" style={{ marginBottom: 14 }}>{g}</h2>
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
          <div className="notice notice--plain"><Icon name="mail" /><span>Sorunuzun yanıtını bulamadınız mı? <Link href="/iletisim" className="accent">Bize yazın</Link> veya <a className="accent" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.</span></div>
        </div>
      </section>
    </>
  );
}

/* ── Bilgi merkezi ──────────────────────────────────────── */
export function KnowledgeView() {
  return (
    <>
      <PageHero eyebrow="Bilgi merkezi" title={<><span className="metal">Batarya teknolojisini</span> <span className="accent">anlamak için.</span></>} crumbs={[{ label: "Bilgi Merkezi" }]} lead="Teknik rehberler, uygulama notları ve doğru seçim için temel bilgiler." />
      <section className="section section--tight">
        <div className="container grid-3">
          {articles.map((a, i) => (
            <article key={a.slug} className="card card--pad card--hover article-card" data-reveal style={d(i * 60)}>
              <div className="meta"><span className="badge">{a.category}</span><span>{a.readingMinutes} dk okuma</span>{a.reviewStatus === "taslak" && <span className="badge badge--sample">Taslak</span>}</div>
              <h2 className="h3"><Link href={`/bilgi-merkezi/${a.slug}`}>{a.title}</Link></h2>
              <p className="muted" style={{ fontSize: ".93rem" }}>{a.excerpt}</p>
              <div className="meta" style={{ marginTop: "auto" }}><time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time></div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export function ArticleView({ article: a }: { article: Article }) {
  const others = articles.filter((x) => x.slug !== a.slug).slice(0, 2);
  return (
    <>
      <PageHero eyebrow={a.category} title={a.title} crumbs={[{ href: "/bilgi-merkezi", label: "Bilgi Merkezi" }, { label: a.title }]} lead={a.excerpt}>
        <div className="row" style={{ marginTop: 18, fontSize: ".85rem", color: "var(--text-mute)" }}>
          <time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time><span>·</span><span>{a.readingMinutes} dk okuma</span>
          {a.reviewStatus === "taslak" && <span className="badge badge--sample">Mühendislik onayı bekleyen taslak</span>}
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
          <div className="section-head"><div><span className="eyebrow">Devamını okuyun</span></div><Link href="/bilgi-merkezi" className="link-arrow">Tüm içerikler <Icon name="arrowRight" /></Link></div>
          <div className="grid-2">{others.map((o) => (
            <article key={o.slug} className="card card--pad card--hover article-card"><div className="meta"><span className="badge">{o.category}</span></div><h3><Link href={`/bilgi-merkezi/${o.slug}`}>{o.title}</Link></h3><p className="muted">{o.excerpt}</p></article>
          ))}</div>
        </div>
      </section>
    </>
  );
}

/* ── Yasal ──────────────────────────────────────────────── */
export function LegalView({ page }: { page: LegalPage }) {
  return (
    <>
      <PageHero eyebrow="Yasal" title={page.title} crumbs={[{ label: page.title }]} lead={page.summary}>
        {!page.approved && (
          <div className="notice notice--amber" style={{ marginTop: 24, maxWidth: 760 }}>
            <Icon name="alert" />
            <span><strong>Taslak şablon — yayıma hazır değildir.</strong> Bu sayfa yalnızca bölüm yapısını gösterir. Metin, şirketin hukuk danışmanı tarafından hazırlanıp onaylandıktan sonra yayımlanmalıdır.</span>
          </div>
        )}
      </PageHero>
      <section className="section section--light section--tight">
        <div className="container container--narrow">
          {page.sections.map((s, i) => (
            <div key={s.heading} className="legal-section">
              <h2 className="h3">{i + 1}. {s.heading}</h2>
              <div className="legal-placeholder">Metin bekleniyor — kapsam: {s.guidance}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
