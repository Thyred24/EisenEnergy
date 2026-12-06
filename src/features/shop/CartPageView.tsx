"use client";
import { Link, useI18n } from "@/i18n/client";
import { useCart } from "./cart";
import { PageHero } from "@/components/PageHero";
import { ProductVisual } from "@/components/ProductVisual";
import { Icon } from "@/components/Icon";
import { QtyControl } from "./CartDrawer";
import { StockTag } from "./bits";
import { commerceConfig } from "@/lib/config";

export function OrderSummary({ cta, discount, promo }: { cta?: React.ReactNode; discount?: { code: string; amount: number } | null; promo?: React.ReactNode }) {
  const { lines, subtotal } = useCart();
  const { m, fmt, price: formatPrice } = useI18n();
  const s = m.shop;
  return (
    <div className="card card--pad summary">
      <h2 className="h3" style={{ marginBottom: 12 }}>{s.summary}</h2>
      {lines.filter((l) => l.product.pricing.mode === "price").map((l) => (
        <div className="summary-row" key={l.productId}><span>{l.product.shortName} × {l.qty}</span><span className="mono">{l.product.pricing.mode === "price" ? formatPrice(l.product.pricing.amount * l.qty) : ""}</span></div>
      ))}
      <div className="summary-row summary-total"><span>{s.subtotal}</span><strong>{formatPrice(subtotal)}</strong></div>
      {discount && <div className="summary-row"><span>{fmt(s.promo, { code: discount.code })}</span><strong style={{ color: "var(--green)" }}>−{formatPrice(discount.amount)}</strong></div>}
      {discount && <div className="summary-row"><span>{s.discounted}</span><strong>{formatPrice(Math.max(0, subtotal - discount.amount))}</strong></div>}
      <div className="summary-row"><span>{s.shipping}</span><span>{commerceConfig.shipping.mode === "tbd" ? s.shippingTbd : commerceConfig.shipping.mode === "free" ? s.shippingFree : formatPrice(commerceConfig.shipping.flatAmount)}</span></div>
      <div className="summary-row"><span>{s.taxes}</span><span>{commerceConfig.pricesIncludeTax === null ? s.taxTbd : commerceConfig.pricesIncludeTax ? s.taxIncl : s.taxExcl}</span></div>
      <p style={{ fontSize: ".78rem", color: "var(--text-mute)", marginTop: 8 }}>{s.summaryNote}</p>
      {promo}
      {cta && <div style={{ marginTop: 16 }}>{cta}</div>}
    </div>
  );
}

export function CartPageView() {
  const { lines, setQty, remove, hasUnbuyable, ready } = useCart();
  const { m, price: formatPrice } = useI18n();
  const s = m.shop;
  return (
    <>
      <PageHero eyebrow={s.shopping} title={s.yourCart} crumbs={[{ label: s.cartAria }]} />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container">
          {!ready ? (
            <div className="skeleton" style={{ height: 220 }} aria-label={s.cartLoading} />
          ) : lines.length === 0 ? (
            <div className="empty">
              <span className="icon-badge"><Icon name="cart" /></span>
              <strong>{s.emptyTitle}</strong>
              <p>{s.emptyPage}</p>
              <div className="row" style={{ justifyContent: "center" }}><Link href="/urunler" className="btn btn--primary">{s.browseProducts}</Link><Link href="/proje-olustur" className="btn btn--ghost">{s.buildProject}</Link></div>
            </div>
          ) : (
            <div className="checkout">
              <div className="form-section">
                {lines.map((l) => (
                  <div className="cart-line" key={l.productId} style={{ gridTemplateColumns: "96px 1fr auto" }}>
                    <div className="cart-thumb" style={{ width: 96, height: 80 }}><ProductVisual kind={l.product.visual.kind} accent={l.product.visual.accent} cells={l.product.visual.cells} /></div>
                    <div className="stack-sm">
                      <h4 style={{ fontSize: "1rem" }}><Link href={`/urunler/${l.product.slug}`}>{l.product.name}</Link></h4>
                      <StockTag stock={l.product.stock} />
                      {l.product.pricing.mode !== "price" && <div className="notice notice--amber" style={{ padding: "8px 12px", fontSize: ".82rem" }}><Icon name="info" /><span>{s.quoteOnlyLine} <Link className="accent" href={`/iletisim?konu=urun-teklifi&urun=${l.product.slug}`}>{s.requestQuoteLower}</Link></span></div>}
                      <div className="row"><QtyControl value={l.qty} onChange={(n) => setQty(l.productId, n)} label={l.product.name} /><button className="btn btn--quiet btn--sm" onClick={() => remove(l.productId)}><Icon name="trash" /> {s.remove}</button></div>
                    </div>
                    <div className="mono" style={{ textAlign: "right" }}>{l.product.pricing.mode === "price" ? formatPrice(l.product.pricing.amount * l.qty) : "—"}</div>
                  </div>
                ))}
                <div className="row row--between" style={{ marginTop: 18 }}>
                  <Link href="/urunler" className="btn btn--quiet"><Icon name="arrowLeft" /> {s.continueShopping}</Link>
                </div>
              </div>
              <OrderSummary cta={
                <>
                  {hasUnbuyable && <div className="notice notice--amber" style={{ marginBottom: 12 }}><Icon name="alert" /><span>{s.unbuyablePage}</span></div>}
                  <Link href="/odeme" className="btn btn--primary btn--lg btn--block" aria-disabled={hasUnbuyable}>{s.checkout} <Icon name="arrowRight" /></Link>
                  <p style={{ fontSize: ".8rem", color: "var(--text-mute)", marginTop: 10, textAlign: "center" }}><Icon name="lock" width={12} height={12} style={{ display: "inline", verticalAlign: "-1px" }} /> {s.guestNote}</p>
                </>
              } />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
