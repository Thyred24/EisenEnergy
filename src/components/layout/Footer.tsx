"use client";
import { Link, useI18n } from "@/i18n/client";
import { siteConfig } from "@/lib/config";
import { getSolutions } from "@/content/solutions";
import { getLegalPages } from "@/content/legal";
import { hasTrustContent } from "@/content/certificates";
import { LanguageSwitcher } from "../LanguageSwitcher";

export function Footer() {
  const { m, fmt, locale } = useI18n();
  const year = new Date().getFullYear();
  const f = m.footer;
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src="/brand/eisen-lockup.webp" alt="Eisen Energy" width={210} height={176} />
            <p><span lang="en">{siteConfig.tagline}</span>. {f.blurb}</p>
            <p style={{ marginTop: 16 }}><a href={`mailto:${siteConfig.email}`} className="link-arrow">{siteConfig.email}</a></p>
            <div style={{ marginTop: 18 }}><LanguageSwitcher variant="inline" /></div>
          </div>
          <div>
            <h3>{f.solutions}</h3>
            <ul>{getSolutions(locale).map((s) => <li key={s.slug}><Link href={`/cozumler/${s.slug}`}>{s.name}</Link></li>)}</ul>
          </div>
          <div>
            <h3>{f.productProject}</h3>
            <ul>
              <li><Link href="/urunler">{f.catalog}</Link></li>
              <li><Link href="/proje-olustur">{f.builder}</Link></li>
              <li><Link href="/sepet">{f.cart}</Link></li>
              <li><Link href="/siparis-takip">{f.orderTrack}</Link></li>
              <li><Link href="/proje-takip">{f.projectTrack}</Link></li>
            </ul>
          </div>
          <div>
            <h3>{f.corporate}</h3>
            <ul>
              <li><Link href="/hakkimizda">{f.about}</Link></li>
              <li><Link href="/uretim-ve-kalite">{f.quality}</Link></li>
              {hasTrustContent && <li><Link href="/sertifikalar">{f.certs}</Link></li>}
              <li><Link href="/bilgi-merkezi">{f.knowledge}</Link></li>
              <li><Link href="/sss">{f.faq}</Link></li>
              <li><Link href="/iletisim">{f.contact}</Link></li>
            </ul>
          </div>
          <div>
            <h3>{f.legal}</h3>
            <ul>{getLegalPages(locale).map((l) => <li key={l.slug}><Link href={`/yasal/${l.slug}`}>{l.title}</Link></li>)}</ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{fmt(f.rights, { year, name: siteConfig.name })}</span>
          <span>{f.sampleNote}</span>
        </div>
      </div>
    </footer>
  );
}
