"use client";
import Link from "next/link";
import { useState } from "react";
import type { CatalogProduct } from "@/lib/services/catalog";
import { getCategory } from "@/content/products";
import { PageHero } from "@/components/PageHero";
import { ProductVisual } from "@/components/ProductVisual";
import { Icon } from "@/components/Icon";
import { useCart } from "./cart";
import { PriceTag, StockTag } from "./bits";
import { QtyControl } from "./CartDrawer";
import { ProductCard, productMeta } from "./ProductCard";

export function ProductDetailView({ product: p, related }: { product: CatalogProduct; related: CatalogProduct[] }) {
  const { add, notify } = useCart();
  const [qty, setQty] = useState(1);
  const cat = getCategory(p.category);
  const buyable = p.pricing.mode === "price" && p.stock !== "out_of_stock";
  const groups = Array.from(new Set(p.specs.map((s) => s.group ?? "Genel")));

  return (
    <>
      <PageHero eyebrow={cat?.name ?? "Ürün"} title={p.name} crumbs={[{ href: "/urunler", label: "Ürünler" }, ...(cat ? [{ href: `/urunler?kategori=${cat.slug}`, label: cat.name }] : []), { label: p.shortName }]} />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container pdp">
          <div className="pdp-media">
            <ProductVisual kind={p.visual.kind} accent={p.visual.accent} cells={p.visual.cells} title={p.name} />
            <span className="caption">Temsili görsel — gerçek ürün fotoğrafı eklenecek</span>
          </div>
          <div className="stack-lg">
            <div className="stack">
              <div className="row">
                {p.sample && <span className="badge badge--sample">Örnek ürün verisi</span>}
                <StockTag stock={p.stock} />
              </div>
              <p className="lead">{p.summary}</p>
              <div className="product-meta">{productMeta(p).map((m) => <span key={m}>{m}</span>)}</div>
            </div>

            <div className="pdp-buy">
              <div className="row row--between" style={{ alignItems: "flex-end" }}>
                <PriceTag pricing={p.pricing} size="lg" />
                {p.leadTime && <span className="muted" style={{ fontSize: ".82rem" }}>{p.leadTime}</span>}
              </div>
              {buyable ? (
                <div className="row" style={{ flexWrap: "nowrap" }}>
                  <QtyControl value={qty} onChange={(n) => setQty(Math.max(1, n))} label={p.name} />
                  <button className="btn btn--primary btn--lg" style={{ flex: 1 }} onClick={() => { add(p.id, qty); notify(`${p.shortName} sepete eklendi`); }}>
                    <Icon name="cart" /> Sepete ekle
                  </button>
                </div>
              ) : p.pricing.mode === "quote" ? (
                <Link href={`/iletisim?konu=urun-teklifi&urun=${p.slug}`} className="btn btn--primary btn--lg btn--block">Teklif iste <Icon name="arrowRight" /></Link>
              ) : (
                <div className="notice notice--red"><Icon name="alert" /><span>Bu ürün şu anda stokta yok. Temin durumu için <Link href={`/iletisim?konu=urun-teklifi&urun=${p.slug}`} className="accent">bize yazın</Link>.</span></div>
              )}
              <Link href="/proje-olustur" className="btn btn--quiet btn--sm" style={{ justifySelf: "start" }}><Icon name="sparkle" /> Emin değil misiniz? Projenize uygun sistemi bulalım</Link>
            </div>

            <div className="stack">
              {p.description.map((t) => <p key={t} className="muted">{t}</p>)}
            </div>

            <div>
              <h2 className="h3" style={{ marginBottom: 6 }}>Teknik özellikler</h2>
              {p.sample && <p className="muted" style={{ fontSize: ".82rem", marginBottom: 10 }}>“Örnek değer” veya “doğrulanacak” ibareli alanlar onaylı ürün verisiyle güncellenecektir.</p>}
              {groups.map((g) => (
                <div key={g} style={{ marginTop: 14 }}>
                  <div className="eyebrow" style={{ fontSize: ".66rem" }}>{g}</div>
                  <dl className="spec-list">
                    {p.specs.filter((s) => (s.group ?? "Genel") === g).map((s) => (
                      <div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            <div className="grid-2" style={{ gap: 16 }}>
              <div className="card card--pad">
                <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 10 }}>Uyumluluk</h3>
                <ul className="ul-check">{p.compatibility.map((c) => <li key={c}><Icon name="check" /><span>{c}</span></li>)}</ul>
              </div>
              {p.warnings.length > 0 && (
                <div className="card card--pad">
                  <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 10 }}>Uyarılar</h3>
                  <ul className="ul-check">{p.warnings.map((c) => <li key={c}><Icon name="alert" style={{ color: "var(--amber)" }} /><span>{c}</span></li>)}</ul>
                </div>
              )}
            </div>
            <div>
              <div className="eyebrow" style={{ marginBottom: 10 }}>Kullanım alanları</div>
              <div className="product-meta">{p.useCases.map((u) => <span key={u}>{u}</span>)}</div>
            </div>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section section--tight">
          <div className="container">
            <div className="section-head"><div><span className="eyebrow">Benzer ürünler</span></div><Link href="/urunler" className="link-arrow">Kataloğa dön <Icon name="arrowRight" /></Link></div>
            <div className="product-grid">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
