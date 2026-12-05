"use client";
import Link from "next/link";
import { useCart } from "./cart";
import { PageHero } from "@/components/PageHero";
import { ProductVisual } from "@/components/ProductVisual";
import { Icon } from "@/components/Icon";
import { QtyControl } from "./CartDrawer";
import { StockTag } from "./bits";
import { formatPrice } from "@/lib/format";
import { commerceConfig } from "@/lib/config";

export function OrderSummary({ cta, discount, promo }: { cta?: React.ReactNode; discount?: { code: string; amount: number } | null; promo?: React.ReactNode }) {
  const { lines, subtotal } = useCart();
  return (
    <div className="card card--pad summary">
      <h2 className="h3" style={{ marginBottom: 12 }}>Sipariş özeti</h2>
      {lines.filter((l) => l.product.pricing.mode === "price").map((l) => (
        <div className="summary-row" key={l.productId}><span>{l.product.shortName} × {l.qty}</span><span className="mono">{l.product.pricing.mode === "price" ? formatPrice(l.product.pricing.amount * l.qty) : ""}</span></div>
      ))}
      <div className="summary-row summary-total"><span>Ara toplam</span><strong>{formatPrice(subtotal)}</strong></div>
      {discount && <div className="summary-row"><span>Promosyon ({discount.code})</span><strong style={{ color: "var(--green)" }}>−{formatPrice(discount.amount)}</strong></div>}
      {discount && <div className="summary-row"><span>İndirimli ara toplam</span><strong>{formatPrice(Math.max(0, subtotal - discount.amount))}</strong></div>}
      <div className="summary-row"><span>Kargo</span><span>{commerceConfig.shipping.mode === "tbd" ? "Belirlenecek" : commerceConfig.shipping.mode === "free" ? "Ücretsiz" : formatPrice(commerceConfig.shipping.flatAmount)}</span></div>
      <div className="summary-row"><span>Vergiler</span><span>{commerceConfig.pricesIncludeTax === null ? "Netleştirilecek" : commerceConfig.pricesIncludeTax ? "Fiyatlara dahil" : "Ayrıca eklenir"}</span></div>
      <p style={{ fontSize: ".78rem", color: "var(--text-mute)", marginTop: 8 }}>Kargo ücreti, vergi ve teslimat koşulları yayın öncesi netleştirilecektir; bu nedenle toplam tutar şu an ara toplamdan oluşur.</p>
      {promo}
      {cta && <div style={{ marginTop: 16 }}>{cta}</div>}
    </div>
  );
}

export function CartPageView() {
  const { lines, setQty, remove, hasUnbuyable, ready } = useCart();
  return (
    <>
      <PageHero eyebrow="Alışveriş" title="Sepetiniz" crumbs={[{ label: "Sepet" }]} />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container">
          {!ready ? (
            <div className="skeleton" style={{ height: 220 }} aria-label="Sepet yükleniyor" />
          ) : lines.length === 0 ? (
            <div className="empty">
              <span className="icon-badge"><Icon name="cart" /></span>
              <strong>Sepetiniz boş</strong>
              <p>Ürün kataloğunu inceleyebilir veya özel bir sistem için proje oluşturabilirsiniz.</p>
              <div className="row" style={{ justifyContent: "center" }}><Link href="/urunler" className="btn btn--primary">Ürünlere göz at</Link><Link href="/proje-olustur" className="btn btn--ghost">Proje oluştur</Link></div>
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
                      {l.product.pricing.mode !== "price" && <div className="notice notice--amber" style={{ padding: "8px 12px", fontSize: ".82rem" }}><Icon name="info" /><span>Teklif ile satılır — <Link className="accent" href={`/iletisim?konu=urun-teklifi&urun=${l.product.slug}`}>teklif iste</Link></span></div>}
                      <div className="row"><QtyControl value={l.qty} onChange={(n) => setQty(l.productId, n)} label={l.product.name} /><button className="btn btn--quiet btn--sm" onClick={() => remove(l.productId)}><Icon name="trash" /> Kaldır</button></div>
                    </div>
                    <div className="mono" style={{ textAlign: "right" }}>{l.product.pricing.mode === "price" ? formatPrice(l.product.pricing.amount * l.qty) : "—"}</div>
                  </div>
                ))}
                <div className="row row--between" style={{ marginTop: 18 }}>
                  <Link href="/urunler" className="btn btn--quiet"><Icon name="arrowLeft" /> Alışverişe devam et</Link>
                </div>
              </div>
              <OrderSummary cta={
                <>
                  {hasUnbuyable && <div className="notice notice--amber" style={{ marginBottom: 12 }}><Icon name="alert" /><span>Ödemeye geçmek için teklif ile satılan veya stokta olmayan ürünleri kaldırın.</span></div>}
                  <Link href="/odeme" className="btn btn--primary btn--lg btn--block" aria-disabled={hasUnbuyable}>Ödemeye geç <Icon name="arrowRight" /></Link>
                  <p style={{ fontSize: ".8rem", color: "var(--text-mute)", marginTop: 10, textAlign: "center" }}><Icon name="lock" width={12} height={12} style={{ display: "inline", verticalAlign: "-1px" }} /> Üyelik gerekmez — misafir olarak devam edin</p>
                </>
              } />
            </div>
          )}
        </div>
      </section>
    </>
  );
}
