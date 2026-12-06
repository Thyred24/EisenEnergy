"use client";
import { Link, useI18n } from "@/i18n/client";
import type { CatalogProduct } from "@/lib/services/catalog";
import { ProductVisual } from "@/components/ProductVisual";
import { Icon } from "@/components/Icon";
import { useCart } from "./cart";
import { PriceTag, StockTag } from "./bits";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/i18n/config";

export function productMeta(p: CatalogProduct, locale: Locale = "tr") {
  const m: string[] = [];
  if (p.nominalVoltage) m.push(`${formatNumber(p.nominalVoltage, 1, locale)} V`);
  if (p.energyWh) m.push(p.energyWh >= 1000 ? `${formatNumber(p.energyWh / 1000, 2, locale)} kWh` : `${p.energyWh} Wh`);
  m.push(p.technology);
  return m;
}

export function ProductCard({ product: p, delay = 0 }: { product: CatalogProduct; delay?: number }) {
  const { add, notify } = useCart();
  const { m: t, fmt, locale } = useI18n();
  const s = t.shop;
  const buyable = p.pricing.mode === "price" && p.stock !== "out_of_stock";
  return (
    <article className="card card--hover product-card" data-reveal style={{ ["--reveal-delay" as string]: `${delay}ms` } as React.CSSProperties}>
      <div className="product-media">
        <div className="badges">
          {p.sample ? <span className="badge badge--sample">{s.sampleProduct}</span> : <span />}
          {p.pricing.mode === "quote" && <span className="badge badge--blue">{s.quoteBadge}</span>}
        </div>
        <ProductVisual kind={p.visual.kind} accent={p.visual.accent} cells={p.visual.cells} title={p.name} />
      </div>
      <div className="product-body">
        <StockTag stock={p.stock} />
        <h3><Link href={`/urunler/${p.slug}`}>{p.name}</Link></h3>
        <p className="muted" style={{ fontSize: ".9rem" }}>{p.summary}</p>
        <div className="product-meta">{productMeta(p, locale).map((m) => <span key={m}>{m}</span>)}</div>
        <div className="product-foot">
          <PriceTag pricing={p.pricing} />
          {buyable ? (
            <button className="btn btn--ghost btn--sm" onClick={() => { add(p.id); notify(fmt(s.addedToCart, { name: p.shortName })); }} aria-label={fmt(s.addAria, { name: p.name })}>
              <Icon name="plus" /> {s.addShort}
            </button>
          ) : p.pricing.mode === "quote" ? (
            <Link className="btn btn--ghost btn--sm" href={`/iletisim?konu=urun-teklifi&urun=${p.slug}`}>{s.requestQuote}</Link>
          ) : (
            <Link className="btn btn--quiet btn--sm" href={`/urunler/${p.slug}`}>{s.inspect}</Link>
          )}
        </div>
      </div>
    </article>
  );
}
