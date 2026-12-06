"use client";
import { Link, useI18n } from "@/i18n/client";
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
  const { m, fmt, locale } = useI18n();
  const s = m.shop;
  const [qty, setQty] = useState(1);
  const cat = getCategory(p.category, locale);
  const buyable = p.pricing.mode === "price" && p.stock !== "out_of_stock";
  const groups = Array.from(new Set(p.specs.map((x) => x.group ?? s.general)));

  return (
    <>
      <PageHero eyebrow={cat?.name ?? s.product} title={p.name} crumbs={[{ href: "/urunler", label: m.nav.products }, ...(cat ? [{ href: `/urunler?kategori=${cat.slug}`, label: cat.name }] : []), { label: p.shortName }]} />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container pdp">
          <div className="pdp-media">
            <ProductVisual kind={p.visual.kind} accent={p.visual.accent} cells={p.visual.cells} title={p.name} />
            <span className="caption">{s.visualCaption}</span>
          </div>
          <div className="stack-lg">
            <div className="stack">
              <div className="row">
                {p.sample && <span className="badge badge--sample">{s.sampleProductData}</span>}
                <StockTag stock={p.stock} />
              </div>
              <p className="lead">{p.summary}</p>
              <div className="product-meta">{productMeta(p, locale).map((x) => <span key={x}>{x}</span>)}</div>
            </div>

            <div className="pdp-buy">
              <div className="row row--between" style={{ alignItems: "flex-end" }}>
                <PriceTag pricing={p.pricing} size="lg" />
                {p.leadTime && <span className="muted" style={{ fontSize: ".82rem" }}>{p.leadTime}</span>}
              </div>
              {buyable ? (
                <div className="row" style={{ flexWrap: "nowrap" }}>
                  <QtyControl value={qty} onChange={(n) => setQty(Math.max(1, n))} label={p.name} />
                  <button className="btn btn--primary btn--lg" style={{ flex: 1 }} onClick={() => { add(p.id, qty); notify(fmt(s.addedToCart, { name: p.shortName })); }}>
                    <Icon name="cart" /> {s.addToCart}
                  </button>
                </div>
              ) : p.pricing.mode === "quote" ? (
                <Link href={`/iletisim?konu=urun-teklifi&urun=${p.slug}`} className="btn btn--primary btn--lg btn--block">{s.requestQuote} <Icon name="arrowRight" /></Link>
              ) : (
                <div className="notice notice--red"><Icon name="alert" /><span>{s.outOfStockText} <Link href={`/iletisim?konu=urun-teklifi&urun=${p.slug}`} className="accent">{s.writeUs}</Link>.</span></div>
              )}
              <Link href="/proje-olustur" className="btn btn--quiet btn--sm" style={{ justifySelf: "start" }}><Icon name="sparkle" /> {s.notSure}</Link>
            </div>

            <div className="stack">
              {p.description.map((t) => <p key={t} className="muted">{t}</p>)}
            </div>

            <div>
              <h2 className="h3" style={{ marginBottom: 6 }}>{s.specs}</h2>
              {p.sample && <p className="muted" style={{ fontSize: ".82rem", marginBottom: 10 }}>{s.specsNote}</p>}
              {groups.map((g) => (
                <div key={g} style={{ marginTop: 14 }}>
                  <div className="eyebrow" style={{ fontSize: ".66rem" }}>{g}</div>
                  <dl className="spec-list">
                    {p.specs.filter((x) => (x.group ?? s.general) === g).map((x) => (
                      <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            <div className="grid-2" style={{ gap: 16 }}>
              <div className="card card--pad">
                <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 10 }}>{s.compatibility}</h3>
                <ul className="ul-check">{p.compatibility.map((c) => <li key={c}><Icon name="check" /><span>{c}</span></li>)}</ul>
              </div>
              {p.warnings.length > 0 && (
                <div className="card card--pad">
                  <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 10 }}>{s.warnings}</h3>
                  <ul className="ul-check">{p.warnings.map((c) => <li key={c}><Icon name="alert" style={{ color: "var(--amber)" }} /><span>{c}</span></li>)}</ul>
                </div>
              )}
            </div>
            <div>
              <div className="eyebrow" style={{ marginBottom: 10 }}>{s.useCases}</div>
              <div className="product-meta">{p.useCases.map((u) => <span key={u}>{u}</span>)}</div>
            </div>
          </div>
        </div>
      </section>
      {related.length > 0 && (
        <section className="section section--tight">
          <div className="container">
            <div className="section-head"><div><span className="eyebrow">{s.similar}</span></div><Link href="/urunler" className="link-arrow">{s.backCatalog} <Icon name="arrowRight" /></Link></div>
            <div className="product-grid">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
          </div>
        </section>
      )}
    </>
  );
}
