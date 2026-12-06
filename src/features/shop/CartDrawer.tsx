"use client";
import { Link, useI18n, useBasePath } from "@/i18n/client";
import { useCallback, useEffect } from "react";
import { useCart } from "./cart";
import { Icon } from "@/components/Icon";
import { ProductVisual } from "@/components/ProductVisual";
import { useOverlay } from "@/components/useLockBody";
import { commerceConfig } from "@/lib/config";

export function QtyControl({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const { m, fmt } = useI18n();
  return (
    <div className="qty" role="group" aria-label={fmt(m.shop.qtyGroup, { name: label })}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label={m.shop.decrease}><Icon name="minus" /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} aria-label={m.shop.increase} disabled={value >= commerceConfig.maxQtyPerItem}><Icon name="plus" /></button>
    </div>
  );
}

export function CartDrawer() {
  const { open, setOpen, lines, subtotal, setQty, remove, hasUnbuyable, toast } = useCart();
  const close = useCallback(() => setOpen(false), [setOpen]);
  const pathname = useBasePath();
  const { m, fmt, price: formatPrice } = useI18n();
  const s = m.shop;
  useEffect(() => { setOpen(false); }, [pathname, setOpen]);
  useOverlay(open, close);

  return (
    <>
      <div className={`drawer-backdrop ${open ? "open" : ""}`} onClick={close} aria-hidden="true" />
      <aside className={`drawer ${open ? "open" : ""}`} aria-label={s.cartAria} aria-hidden={!open} inert={!open}>
        <div className="drawer-head">
          <strong style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>{s.yourCart}</strong>
          <button className="icon-btn" onClick={close} aria-label={s.closeCart}><Icon name="close" /></button>
        </div>
        <div className="drawer-body">
          {lines.length === 0 ? (
            <div className="empty" style={{ border: 0 }}>
              <span className="icon-badge"><Icon name="cart" /></span>
              <strong>{s.emptyTitle}</strong>
              <p>{s.emptyDrawer}</p>
              <Link href="/urunler" className="btn btn--ghost" onClick={close}>{s.browse}</Link>
            </div>
          ) : (
            lines.map((l) => (
              <div className="cart-line" key={l.productId}>
                <div className="cart-thumb"><ProductVisual kind={l.product.visual.kind} accent={l.product.visual.accent} cells={l.product.visual.cells} /></div>
                <div className="stack-sm">
                  <h4><Link href={`/urunler/${l.product.slug}`} onClick={close}>{l.product.name}</Link></h4>
                  <QtyControl value={l.qty} onChange={(n) => setQty(l.productId, n)} label={l.product.name} />
                  {l.product.pricing.mode !== "price" && <p className="badge badge--amber">{s.quoteOnly}</p>}
                  {l.product.stock === "out_of_stock" && <p className="badge badge--red">{s.outOfStock}</p>}
                </div>
                <div style={{ textAlign: "right" }} className="stack-sm">
                  <div className="mono" style={{ fontSize: ".9rem" }}>{l.product.pricing.mode === "price" ? formatPrice(l.product.pricing.amount * l.qty) : "—"}</div>
                  <button className="btn btn--quiet btn--sm" onClick={() => remove(l.productId)} aria-label={fmt(s.removeAria, { name: l.product.name })}><Icon name="trash" /></button>
                </div>
              </div>
            ))
          )}
        </div>
        {lines.length > 0 && (
          <div className="drawer-foot stack">
            <div className="summary-row"><span>{s.subtotal}</span><strong>{formatPrice(subtotal)}</strong></div>
            <p style={{ fontSize: ".78rem", color: "var(--text-mute)" }}>{s.taxShippingLater}</p>
            {hasUnbuyable && <div className="notice notice--amber"><Icon name="alert" /><span>{s.unbuyableDrawer}</span></div>}
            <div className="row" style={{ gap: 10 }}>
              <Link href="/sepet" className="btn btn--ghost" style={{ flex: 1 }} onClick={close}>{s.goCart}</Link>
              <Link href="/odeme" className="btn btn--primary" style={{ flex: 1 }} onClick={close} aria-disabled={hasUnbuyable}>{s.checkout}</Link>
            </div>
          </div>
        )}
      </aside>
      <div className="toast-wrap" aria-live="polite">{toast && <div className="toast"><Icon name="check" />{toast}</div>}</div>
    </>
  );
}
