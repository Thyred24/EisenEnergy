import Link from "next/link";
import { siteConfig } from "@/lib/config";
import { solutions } from "@/content/solutions";
import { legalPages } from "@/content/legal";
import { hasTrustContent } from "@/content/certificates";

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src="/brand/eisen-lockup.webp" alt="Eisen Energy" width={210} height={176} />
            <p>{siteConfig.tagline}. Enerji depolama, mikromobilite, savunma ve endüstriyel uygulamalar için lityum batarya çözümleri.</p>
            <p style={{ marginTop: 16 }}><a href={`mailto:${siteConfig.email}`} className="link-arrow">{siteConfig.email}</a></p>
          </div>
          <div>
            <h3>Çözümler</h3>
            <ul>{solutions.map((s) => <li key={s.slug}><Link href={`/cozumler/${s.slug}`}>{s.name}</Link></li>)}</ul>
          </div>
          <div>
            <h3>Ürün & Proje</h3>
            <ul>
              <li><Link href="/urunler">Ürün kataloğu</Link></li>
              <li><Link href="/proje-olustur">Proje oluşturucu</Link></li>
              <li><Link href="/sepet">Sepet</Link></li>
              <li><Link href="/siparis-takip">Sipariş takip</Link></li>
              <li><Link href="/proje-takip">Proje takip</Link></li>
            </ul>
          </div>
          <div>
            <h3>Kurumsal</h3>
            <ul>
              <li><Link href="/hakkimizda">Hakkımızda</Link></li>
              <li><Link href="/uretim-ve-kalite">Üretim ve kalite</Link></li>
              {hasTrustContent && <li><Link href="/sertifikalar">Sertifikalar</Link></li>}
              <li><Link href="/bilgi-merkezi">Bilgi merkezi</Link></li>
              <li><Link href="/sss">SSS</Link></li>
              <li><Link href="/iletisim">İletişim</Link></li>
            </ul>
          </div>
          <div>
            <h3>Yasal</h3>
            <ul>{legalPages.map((l) => <li key={l.slug}><Link href={`/yasal/${l.slug}`}>{l.title.replace(" ve Ön Bilgilendirme", "")}</Link></li>)}</ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {year} {siteConfig.name}. Tüm hakları saklıdır.</span>
          <span>Ürün bilgileri ve fiyatlar örnek içeriktir; yayından önce güncellenecektir.</span>
        </div>
      </div>
    </footer>
  );
}
