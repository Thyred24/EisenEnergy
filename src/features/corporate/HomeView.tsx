import Link from "next/link";
import { HeroVisual } from "@/components/HeroVisual";
import { Icon, type IconName } from "@/components/Icon";
import { solutions } from "@/content/solutions";
import { articles } from "@/content/articles";
import { ProductCard } from "@/features/shop/ProductCard";
import type { CatalogProduct } from "@/lib/services/catalog";
import { formatDate } from "@/lib/format";

const solutionIcon: Record<string, IconName> = { storage: "storage", mobility: "mobility", shield: "shield", factory: "factory" };

export function HomeView({ featured }: { featured: CatalogProduct[] }) {
  return (
    <>
      {/* ── Açılış ── */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy hero-load">
            <span className="eyebrow" lang="en">Advanced Lithium Energy</span>
            <h1 className="display">
              <span className="metal">Enerjiyi depolamanın</span>{" "}
              <span className="accent">mühendislikle</span> <span className="metal">tasarlanmış hâli.</span>
            </h1>
            <p className="lead">
              Enerji depolama, mikromobilite, savunma ve endüstriyel uygulamalar için lityum batarya çözümleri.
              Hazır ürünleri inceleyin ya da ihtiyacınızı anlatın; sisteminiz için bir ön değerlendirme oluşturalım.
            </p>
            <div className="hero-actions">
              <Link href="/proje-olustur" className="btn btn--primary btn--lg"><Icon name="sparkle" /> Projenizi oluşturun</Link>
              <Link href="/urunler" className="btn btn--ghost btn--lg">Ürünleri inceleyin <Icon name="arrowRight" /></Link>
            </div>
            <ul className="hero-points">
              <li><Icon name="check" /> Üyelik gerektirmez</li>
              <li><Icon name="check" /> Uygulamaya özel sistem yaklaşımı</li>
              <li><Icon name="check" /> Mühendis doğrulamalı süreç</li>
            </ul>
          </div>
          <div className="hero-visual" aria-hidden="false"><HeroVisual /></div>
        </div>
      </section>

      {/* ── Odak alanları ── */}
      <section className="section" aria-labelledby="odak">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="eyebrow">Odak alanlarımız</span>
              <h2 id="odak" className="h2">Her uygulamanın enerji ihtiyacı farklıdır.</h2>
            </div>
            <p className="muted">Sabit depolamadan zorlu saha koşullarına kadar, bataryayı çalışacağı ortamın gereksinimlerine göre ele alıyoruz.</p>
          </div>
          <div className="grid-4">
            {solutions.map((s, i) => (
              <article key={s.slug} className="card card--pad card--hover card--scan" data-reveal style={{ ["--reveal-delay" as string]: `${i * 70}ms` } as React.CSSProperties}>
                <div className="sector">
                  <span className="sector-index">0{i + 1}</span>
                  <span className="icon-badge"><Icon name={solutionIcon[s.icon]} /></span>
                  <h3>{s.name}</h3>
                  <p>{s.lead}</p>
                  <Link href={`/cozumler/${s.slug}`} className="link-arrow">Detaylar <Icon name="arrowRight" /><span className="sr-only">: {s.name}</span></Link>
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
            <span className="eyebrow">Akıllı proje oluşturucu</span>
            <h2 id="builder-title" className="h2" style={{ marginTop: 14 }}>İhtiyacınızı anlatın, sistem yaklaşımınızı görün.</h2>
            <p className="lead" style={{ marginTop: 16 }}>Kendi cümlelerinizle başlayın; gerisini adım adım birlikte tamamlayalım. Sonuçta önerilen batarya teknolojisini, gerilim sınıfını ve kapasite aralığını gerekçeleriyle birlikte görürsünüz.</p>
            <ol className="steps-list" style={{ marginTop: 28 }}>
              <li><div><strong>İhtiyacınızı yazın</strong><span>“Karavanımda buzdolabı ve aydınlatmayı 2 gün çalıştırmak istiyorum” gibi.</span></div></li>
              <li><div><strong>Eksikleri tamamlayın</strong><span>Yükler, gerilim, çalışma süresi ve çevre koşulları için yönlendirici sorular.</span></div></li>
              <li><div><strong>Ön değerlendirmeyi inceleyin</strong><span>Varsayımlar ve doğrulanması gereken noktalar açıkça listelenir.</span></div></li>
              <li><div><strong>Teklif isteyin</strong><span>Üyelik olmadan talebinizi iletin; mühendislerimiz sizinle iletişime geçsin.</span></div></li>
            </ol>
            <Link href="/proje-olustur" className="btn btn--primary btn--lg" style={{ marginTop: 20 }}>Oluşturucuyu başlat <Icon name="arrowRight" /></Link>
          </div>
          <div className="mock-result" data-reveal style={{ ["--reveal-delay" as string]: "120ms" } as React.CSSProperties} aria-label="Örnek sonuç ekranı">
            <div className="row row--between">
              <span className="badge badge--green"><span className="dot dot--pulse" /> Ön değerlendirme</span>
              <span className="mono" style={{ fontSize: ".72rem", color: "var(--text-mute)" }}>ÖRNEK GÖSTERİM</span>
            </div>
            <h3 className="h3" style={{ marginTop: 14 }}>Karavan / mobil yaşam</h3>
            <div className="kv">
              <div><small>Teknoloji</small><b>LFP</b></div>
              <div><small>Gerilim</small><b>12 V</b></div>
              <div><small>Kapasite</small><b>Aralık</b></div>
            </div>
            <div className="stack-sm">
              {[
                ["Yük bilgisi", 100],
                ["Çalışma süresi", 100],
                ["Çevre koşulları", 60],
              ].map(([l, v]) => (
                <div key={l as string}>
                  <div className="row row--between" style={{ fontSize: ".8rem", color: "var(--text-dim)", marginBottom: 6 }}><span>{l}</span><span className="mono">{v}%</span></div>
                  <div className="bar"><i style={{ width: `${v}%` }} /></div>
                </div>
              ))}
            </div>
            <div className="notice notice--plain" style={{ marginTop: 18, fontSize: ".82rem" }}><Icon name="info" /><span>Sonuçlar üretim öncesinde Eisen Energy mühendisleri tarafından doğrulanır.</span></div>
          </div>
        </div>
      </section>

      {/* ── Ürünler ── */}
      <section className="section" aria-labelledby="urunler-title">
        <div className="container">
          <div className="section-head" data-reveal>
            <div>
              <span className="eyebrow">Ürün kataloğu</span>
              <h2 id="urunler-title" className="h2">Hazır çözümler, şeffaf teknik bilgi.</h2>
            </div>
            <Link href="/urunler" className="link-arrow">Tüm ürünler <Icon name="arrowRight" /></Link>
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
              <span className="eyebrow">Çalışma şeklimiz</span>
              <h2 id="surec-title" className="h2">Fikirden çalışan sisteme.</h2>
            </div>
            <p className="muted">Her proje, ihtiyacın doğru anlaşılmasıyla başlar ve mühendislik doğrulamasıyla şekillenir.</p>
          </div>
          <div className="process">
            {[
              ["İhtiyaç", "Uygulama, yükler ve çalışma koşulları tanımlanır."],
              ["Ön değerlendirme", "Teknoloji, gerilim ve kapasite aralığı belirlenir."],
              ["Mühendis doğrulaması", "Hesaplar, güvenlik ve uyumluluk incelenir."],
              ["Teklif", "Sistem kapsamı ve koşullar paylaşılır."],
              ["Üretim ve teslim", "Onaylanan tasarım hayata geçirilir."],
            ].map(([t, d], i) => (
              <div key={t} className="process-step" data-reveal style={{ ["--reveal-delay" as string]: `${i * 60}ms` } as React.CSSProperties}>
                <h3>{t}</h3>
                <p>{d}</p>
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
              <span className="eyebrow">Yaklaşımımız</span>
              <h2 id="ilkeler-title" className="h2">Güvenle depolanan enerji için üç ilke.</h2>
            </div>
          </div>
          <div className="grid-3">
            {([
              ["chip", "Akıllı yönetim mimarisi", "Batarya yönetim sistemi; hücre dengesini, sıcaklığı ve akım sınırlarını sürekli izleyerek sistemi korur."],
              ["gauge", "Uzun çevrim ömrü", "Kimya seçimi, kullanım derinliği ve şarj profili birlikte ele alınarak kapasitenin uzun süre korunması hedeflenir."],
              ["shield", "Önce güvenlik", "Koruma katmanları ve arıza senaryoları tasarımın başında tanımlanır; yüksek riskli uygulamalar mühendis onayından geçer."],
            ] as [IconName, string, string][]).map(([icon, t, d], i) => (
              <article key={t} className="card card--pad" data-reveal style={{ ["--reveal-delay" as string]: `${i * 80}ms` } as React.CSSProperties}>
                <span className="icon-badge"><Icon name={icon} /></span>
                <h3 className="h3" style={{ margin: "18px 0 8px" }}>{t}</h3>
                <p className="muted" style={{ fontSize: ".95rem" }}>{d}</p>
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
              <span className="eyebrow">Bilgi merkezi</span>
              <h2 id="bilgi-title" className="h2">Doğru seçim için teknik rehberler.</h2>
            </div>
            <Link href="/bilgi-merkezi" className="link-arrow">Tüm içerikler <Icon name="arrowRight" /></Link>
          </div>
          <div className="grid-3">
            {articles.slice(0, 3).map((a, i) => (
              <article key={a.slug} className="card card--pad card--hover article-card" data-reveal style={{ ["--reveal-delay" as string]: `${i * 70}ms` } as React.CSSProperties}>
                <div className="meta"><span className="badge">{a.category}</span><span>{a.readingMinutes} dk okuma</span></div>
                <h3><Link href={`/bilgi-merkezi/${a.slug}`}>{a.title}</Link></h3>
                <p className="muted" style={{ fontSize: ".93rem" }}>{a.excerpt}</p>
                <div className="meta" style={{ marginTop: "auto" }}><time dateTime={a.publishedAt}>{formatDate(a.publishedAt)}</time></div>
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
              <span className="eyebrow">Birlikte tasarlayalım</span>
              <h2 className="h2" style={{ marginTop: 14 }}>Projenizi konuşalım.</h2>
              <p className="lead" style={{ marginTop: 12 }}>Özel bir batarya sistemine mi ihtiyacınız var? Ön değerlendirmenizi oluşturun veya ekibimize doğrudan yazın.</p>
            </div>
            <div className="row">
              <Link href="/proje-olustur" className="btn btn--primary btn--lg">Proje oluştur</Link>
              <Link href="/iletisim" className="btn btn--ghost btn--lg">İletişime geç</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
