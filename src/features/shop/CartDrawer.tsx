"use client";
import Link from "next/link";
import { useCallback, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "./cart";
import { Icon } from "@/components/Icon";
import { ProductVisual } from "@/components/ProductVisual";
import { useOverlay } from "@/components/useLockBody";
import { formatPrice } from "@/lib/format";
import { commerceConfig } from "@/lib/config";

export function QtyControl({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="qty" role="group" aria-label={`${label} adedi`}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Azalt"><Icon name="minus" /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" onClick={() => onChange(value + 1)} aria-label="Artır" disabled={value >= commerceConfig.maxQtyPerItem}><Icon name="plus" /></button>
    </div>
  );
}

export function CartDrawer() {
  const { open, setOpen, lines, subtotal, setQty, remove, hasUnbuyable, toast } = useCart();
  const close = useCallback(() => setOpen(false), [setOpen]);
  const pathname = usePathname();
  useEffect(() => { setOpen(false); }, [pathname, setOpen]);
  useOverlay(open, close);

  return (
    <>
      <div className={`drawer-backdrop ${open ? "open" : ""}`} onClick={close} aria-hidden="true" />
      <aside className={`drawer ${open ? "open" : ""}`} aria-label="Sepet" aria-hidden={!open} inert={!open}>
        <div className="drawer-head">
          <strong style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>Sepetiniz</strong>
          <button className="icon-btn" onClick={close} aria-label="Sepeti kapat"><Icon name="close" /></button>
        </div>
        <div className="drawer-body">
          {lines.length === 0 ? (
            <div className="empty" style={{ border: 0 }}>
              <span className="icon-badge"><Icon name="cart" /></span>
              <strong>Sepetiniz boş</strong>
              <p>Ürün kataloğuna göz atın veya ihtiyacınıza özel bir sistem için proje oluşturun.</p>
              <Link href="/urunler" className="btn btn--ghost" onClick={close}>Ürünleri incele</Link>
            </div>
          ) : (
            lines.map((l) => (
              <div className="cart-line" key={l.productId}>
                <div className="cart-thumb"><ProductVisual kind={l.product.visual.kind} accent={l.product.visual.accent} cells={l.product.visual.cells} /></div>
                <div className="stack-sm">
                  <h4><Link href={`/urunler/${l.product.slug}`} onClick={close}>{l.product.name}</Link></h4>
                  <QtyControl value={l.qty} onChange={(n) => setQty(l.productId, n)} label={l.product.name} />
                  {l.product.pricing.mode !== "price" && <p className="badge badge--amber">Teklif ile satılır</p>}
                  {l.product.stock === "out_of_stock" && <p className="badge badge--red">Stokta yok</p>}
                </div>
                <div style={{ textAlign: "right" }} className="stack-sm">
                  <div className="mono" style={{ fontSize: ".9rem" }}>{l.product.pricing.mode === "price" ? formatPrice(l.product.pricing.amount * l.qty) : "—"}</div>
                  <button className="btn btn--quiet btn--sm" onClick={() => remove(l.productId)} aria-label={`${l.product.name} ürününü kaldır`}><Icon name="trash" /></button>
                </div>
              </div>
            ))
          )}
        </div>
        {lines.length > 0 && (
          <div className="drawer-foot stack">
            <div className="summary-row"><span>Ara toplam</span><strong>{formatPrice(subtotal)}</strong></div>
            <p style={{ fontSize: ".78rem", color: "var(--text-mute)" }}>Kargo ve vergi bilgileri ödeme adımında gösterilir.</p>
            {hasUnbuyable && <div className="notice notice--amber"><Icon name="alert" /><span>Sepette teklif ile satılan veya stokta olmayan ürün var; ödeme öncesi kaldırılması gerekir.</span></div>}
            <div className="row" style={{ gap: 10 }}>
              <Link href="/sepet" className="btn btn--ghost" style={{ flex: 1 }} onClick={close}>Sepete git</Link>
              <Link href="/odeme" className="btn btn--primary" style={{ flex: 1 }} onClick={close} aria-disabled={hasUnbuyable}>Ödemeye geç</Link>
            </div>
          </div>
        )}
      </aside>
      <div className="toast-wrap" aria-live="polite">{toast && <div className="toast"><Icon name="check" />{toast}</div>}</div>
    </>
  );
}
