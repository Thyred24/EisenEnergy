"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useCart } from "./cart";
import { OrderSummary } from "./CartPageView";
import { PageHero } from "@/components/PageHero";
import { Field, Honeypot } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";
import { formatPrice } from "@/lib/format";

type Addr = { line: string; district: string; city: string; postalCode: string; country: string };
const emptyAddr: Addr = { line: "", district: "", city: "", postalCode: "", country: "Türkiye" };

export function CheckoutView({ payment, promoEnabled = false }: { payment: { mode: "test" | "live" | "unavailable"; label: string }; promoEnabled?: boolean }) {
  const router = useRouter();
  const { lines, subtotal, hasUnbuyable, clear, ready } = useCart();
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", company: "", taxId: "" });
  const [shipping, setShipping] = useState<Addr>(emptyAddr);
  const [billingSame, setBillingSame] = useState(true);
  const [billing, setBilling] = useState<Addr>(emptyAddr);
  const [note, setNote] = useState("");
  const [consents, setConsents] = useState({ kvkk: false, distanceSales: false });
  const [website, setWebsite] = useState("");
  const [promoApplied, setPromoApplied] = useState<{ code: string; amount: number; label: string } | null>(null);
  // Sepet değişirse uygulanmış indirim geçersizleşir; sunucuda yeniden doğrulanması gerekir
  useEffect(() => { setPromoApplied(null); }, [subtotal]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [msg, setMsg] = useState("");

  const clearErr = (k: string) => setErrors((e) => { if (!e[k]) return e; const n = { ...e }; delete n[k]; return n; });

  function validate() {
    const e: Record<string, string> = {};
    if (customer.name.trim().length < 2) e["customer.name"] = "Ad soyad giriniz.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email.trim())) e["customer.email"] = "Geçerli bir e-posta giriniz.";
    if (!/^[+()\d\s-]{7,20}$/.test(customer.phone.trim())) e["customer.phone"] = "Geçerli bir telefon giriniz.";
    if (shipping.line.trim().length < 5) e["shipping.line"] = "Açık adres giriniz.";
    if (shipping.city.trim().length < 2) e["shipping.city"] = "Şehir giriniz.";
    if (!billingSame) {
      if (billing.line.trim().length < 5) e["billing.line"] = "Açık adres giriniz.";
      if (billing.city.trim().length < 2) e["billing.city"] = "Şehir giriniz.";
    }
    if (!consents.kvkk) e["consents.kvkk"] = "Aydınlatma metnini onaylayınız.";
    if (!consents.distanceSales) e["consents.distanceSales"] = "Ön bilgilendirme ve mesafeli satış sözleşmesini onaylayınız.";
    return e;
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(Object.keys(e)[0].replace(".", "-"))?.focus();
      setMsg("Lütfen işaretli alanları kontrol edin."); setState("error");
      return;
    }
    setState("loading"); setMsg("");
    const r = await postJson<{ number: string; email: string; paymentMode: string }>("/api/orders", {
      items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
      customer, shippingAddress: shipping, billingSame, billingAddress: billingSame ? undefined : billing, customerNote: note, consents, website, promoCode: promoApplied?.code,
    });
    if (r.ok && r.data) {
      try { sessionStorage.setItem("ee_last_order", JSON.stringify(r.data)); } catch { /* yok say */ }
      clear();
      router.push(`/siparis-tamamlandi?no=${encodeURIComponent(r.data.number)}`);
      return;
    }
    setState("error"); setMsg(r.error ?? "Sipariş oluşturulamadı."); if (r.fieldErrors) setErrors(r.fieldErrors);
  }

  const addrFields = (prefix: "shipping" | "billing", v: Addr, set: (a: Addr) => void) => (
    <div className="form-grid">
      <Field id={`${prefix}-line`} label="Açık adres" required error={errors[`${prefix}.line`]} className="span-2">
        <textarea id={`${prefix}-line`} className="textarea" rows={2} style={{ minHeight: 80 }} autoComplete={`${prefix === "shipping" ? "shipping" : "billing"} street-address`} value={v.line} onChange={(e) => { set({ ...v, line: e.target.value }); clearErr(`${prefix}.line`); }} aria-invalid={!!errors[`${prefix}.line`]} />
      </Field>
      <Field id={`${prefix}-district`} label="İlçe"><input id={`${prefix}-district`} className="input" value={v.district} onChange={(e) => set({ ...v, district: e.target.value })} /></Field>
      <Field id={`${prefix}-city`} label="Şehir" required error={errors[`${prefix}.city`]}>
        <input id={`${prefix}-city`} className="input" autoComplete={`${prefix === "shipping" ? "shipping" : "billing"} address-level1`} value={v.city} onChange={(e) => { set({ ...v, city: e.target.value }); clearErr(`${prefix}.city`); }} aria-invalid={!!errors[`${prefix}.city`]} />
      </Field>
      <Field id={`${prefix}-postal`} label="Posta kodu"><input id={`${prefix}-postal`} className="input" inputMode="numeric" autoComplete={`${prefix === "shipping" ? "shipping" : "billing"} postal-code`} value={v.postalCode} onChange={(e) => set({ ...v, postalCode: e.target.value })} /></Field>
      <Field id={`${prefix}-country`} label="Ülke"><input id={`${prefix}-country`} className="input" value={v.country} onChange={(e) => set({ ...v, country: e.target.value })} /></Field>
    </div>
  );

  const purchasable = lines.filter((l) => l.product.pricing.mode === "price");

  return (
    <>
      <PageHero eyebrow="Güvenli ödeme" title="Misafir ödeme" crumbs={[{ href: "/sepet", label: "Sepet" }, { label: "Ödeme" }]} lead="Hesap oluşturmadan siparişinizi tamamlayın. Sipariş numaranız e-posta adresinize gönderilir.">
        {payment.mode === "test" && <div className="badge badge--amber" style={{ marginTop: 18, height: "auto", padding: "6px 12px", whiteSpace: "normal" }} role="note"><span className="dot" /> Test modu: ödeme sağlayıcısı henüz bağlanmadı, gerçek ödeme alınmaz.</div>}
      </PageHero>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container">
          {!ready ? <div className="skeleton" style={{ height: 320 }} /> : purchasable.length === 0 ? (
            <div className="empty">
              <span className="icon-badge"><Icon name="cart" /></span>
              <strong>Ödeme için sepetinizde ürün yok</strong>
              <p>Satın alınabilir ürünleri sepete ekledikten sonra bu sayfaya dönebilirsiniz.</p>
              <Link href="/urunler" className="btn btn--primary">Ürünlere göz at</Link>
            </div>
          ) : hasUnbuyable ? (
            <div className="empty">
              <span className="icon-badge" style={{ color: "var(--amber)" }}><Icon name="alert" /></span>
              <strong>Sepetinizi gözden geçirin</strong>
              <p>Sepetinizde teklif ile satılan veya stokta olmayan ürünler var. Ödemeye devam etmek için bu ürünleri kaldırın.</p>
              <Link href="/sepet" className="btn btn--primary">Sepete dön</Link>
            </div>
          ) : (
            <form className="checkout" onSubmit={submit} noValidate>
              <div style={{ position: "relative" }}>
                <Honeypot value={website} onChange={setWebsite} />
                <div className="form-section">
                  <h2><span>1</span> İletişim bilgileri</h2>
                  <div className="form-grid">
                    <Field id="customer-name" label="Ad soyad" required error={errors["customer.name"]}>
                      <input id="customer-name" className="input" autoComplete="name" value={customer.name} onChange={(e) => { setCustomer({ ...customer, name: e.target.value }); clearErr("customer.name"); }} aria-invalid={!!errors["customer.name"]} />
                    </Field>
                    <Field id="customer-email" label="E-posta" required error={errors["customer.email"]} hint="Sipariş numaranız bu adrese gönderilir.">
                      <input id="customer-email" type="email" className="input" autoComplete="email" value={customer.email} onChange={(e) => { setCustomer({ ...customer, email: e.target.value }); clearErr("customer.email"); }} aria-invalid={!!errors["customer.email"]} />
                    </Field>
                    <Field id="customer-phone" label="Telefon" required error={errors["customer.phone"]}>
                      <input id="customer-phone" type="tel" className="input" autoComplete="tel" value={customer.phone} onChange={(e) => { setCustomer({ ...customer, phone: e.target.value }); clearErr("customer.phone"); }} aria-invalid={!!errors["customer.phone"]} />
                    </Field>
                    <Field id="customer-company" label="Firma (isteğe bağlı)">
                      <input id="customer-company" className="input" autoComplete="organization" value={customer.company} onChange={(e) => setCustomer({ ...customer, company: e.target.value })} />
                    </Field>
                  </div>
                </div>
                <div className="form-section">
                  <h2><span>2</span> Teslimat adresi</h2>
                  {addrFields("shipping", shipping, setShipping)}
                </div>
                <div className="form-section">
                  <h2><span>3</span> Fatura bilgileri</h2>
                  <label className="check" htmlFor="billingSame"><input id="billingSame" type="checkbox" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} /><span>Fatura adresi teslimat adresiyle aynı</span></label>
                  {!billingSame && <div style={{ marginTop: 18 }}>{addrFields("billing", billing, setBilling)}</div>}
                  <div className="form-grid" style={{ marginTop: 18 }}>
                    <Field id="taxId" label="Vergi / T.C. kimlik no (isteğe bağlı)" hint="Fatura gereksinimleri pazar kararına göre netleşecektir.">
                      <input id="taxId" className="input" inputMode="numeric" value={customer.taxId} onChange={(e) => setCustomer({ ...customer, taxId: e.target.value })} />
                    </Field>
                    <Field id="note" label="Sipariş notu"><input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
                  </div>
                </div>
                <div className="form-section">
                  <h2><span>4</span> Ödeme</h2>
                  {payment.mode === "test" && (
                    <div className="notice notice--amber"><Icon name="info" /><span><strong>Test modu — gerçek ödeme alınmaz.</strong> Ödeme sağlayıcısı (ör. iyzico, PayTR) seçilip yapılandırıldığında kart bilgileri sağlayıcının güvenli ödeme formunda alınacaktır. Bu sitede kart bilgisi saklanmaz.</span></div>
                  )}
                  {payment.mode === "unavailable" && (
                    <div className="notice notice--red"><Icon name="alert" /><span>{payment.label}. Şu anda sipariş alınamıyor.</span></div>
                  )}
                  {payment.mode === "live" && <div className="notice"><Icon name="lock" /><span>{payment.label}</span></div>}
                  <div className="stack" style={{ marginTop: 18 }}>
                    <label className="check" htmlFor="consents-kvkk">
                      <input id="consents-kvkk" type="checkbox" checked={consents.kvkk} onChange={(e) => { setConsents({ ...consents, kvkk: e.target.checked }); clearErr("consents.kvkk"); }} aria-invalid={!!errors["consents.kvkk"]} />
                      <span><Link href="/yasal/kvkk-aydinlatma-metni" target="_blank">KVKK Aydınlatma Metni</Link>’ni okudum.</span>
                    </label>
                    {errors["consents.kvkk"] && <span className="error" role="alert" style={{ color: "var(--red)", fontSize: ".8rem" }}>{errors["consents.kvkk"]}</span>}
                    <label className="check" htmlFor="consents-distanceSales">
                      <input id="consents-distanceSales" type="checkbox" checked={consents.distanceSales} onChange={(e) => { setConsents({ ...consents, distanceSales: e.target.checked }); clearErr("consents.distanceSales"); }} aria-invalid={!!errors["consents.distanceSales"]} />
                      <span><Link href="/yasal/mesafeli-satis-sozlesmesi" target="_blank">Ön bilgilendirme formu ve mesafeli satış sözleşmesi</Link>’ni okudum, kabul ediyorum.</span>
                    </label>
                    {errors["consents.distanceSales"] && <span className="error" role="alert" style={{ color: "var(--red)", fontSize: ".8rem" }}>{errors["consents.distanceSales"]}</span>}
                  </div>
                </div>
              </div>
              <OrderSummary discount={promoApplied} promo={<PromoField enabled={promoEnabled} items={lines.map((l) => ({ productId: l.productId, qty: l.qty }))} applied={promoApplied} onApply={setPromoApplied} serverError={errors.promoCode} />} cta={
                <>
                  {state === "error" && msg && <div className="notice notice--red" role="alert" style={{ marginBottom: 12 }}><Icon name="alert" /><span>{msg}</span></div>}
                  <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={state === "loading" || payment.mode === "unavailable"}>
                    {state === "loading" ? <><span className="spinner" /> Sipariş oluşturuluyor…</> : payment.mode === "test" ? <>Test siparişi oluştur (ödeme alınmaz)</> : <>Siparişi tamamla · {formatPrice(Math.max(0, subtotal - (promoApplied?.amount ?? 0)))}</>}
                  </button>
                </>
              } />
            </form>
          )}
        </div>
      </section>
    </>
  );
}

/**
 * Promosyon kodu alanı. İndirim tutarı YALNIZCA sunucudan gelir ve sipariş
 * oluşturulurken sunucuda yeniden doğrulanır. Onaylı kural yoksa alan devre dışıdır.
 */
function PromoField({ enabled, items, applied, onApply, serverError }: {
  enabled: boolean; items: { productId: string; qty: number }[];
  applied: { code: string; amount: number; label: string } | null;
  onApply: (v: { code: string; amount: number; label: string } | null) => void;
  serverError?: string;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function apply() {
    if (!code.trim()) { setState("error"); setMsg("Promosyon kodunu giriniz."); return; }
    setState("loading"); setMsg("");
    const r = await postJson<{ code: string; discount: number; label: string }>("/api/promo", { code, items });
    if (r.ok && r.data) { onApply({ code: r.data.code, amount: r.data.discount, label: r.data.label }); setState("idle"); setCode(""); }
    else { setState("error"); setMsg(r.error ?? "Kod doğrulanamadı."); }
  }

  return (
    <div className="promo">
      {applied ? (
        <div className="promo-applied" role="status">
          <span><strong className="mono">{applied.code}</strong> uygulandı · {applied.label}</span>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => onApply(null)} aria-label={`${applied.code} promosyon kodunu kaldır`}>Kaldır</button>
        </div>
      ) : (
        <>
          <button type="button" className="promo-toggle" aria-expanded={open} aria-controls="promo-panel" onClick={() => setOpen((v) => !v)}><Icon name="plus" /> Promosyon kodunuz var mı?</button>
          {open && (
            <div id="promo-panel">
              <label htmlFor="promo-code" className="sr-only">Promosyon kodu</label>
              <div className="promo-row">
                <input id="promo-code" className="input mono" autoComplete="off" spellCheck={false} maxLength={32} placeholder={enabled ? "KOD" : "Henüz etkin değil"} value={code} disabled={!enabled}
                  onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void apply(); } }}
                  aria-invalid={state === "error" || !!serverError || undefined} aria-describedby="promo-help" />
                <button type="button" className="btn btn--ghost btn--sm" onClick={apply} disabled={!enabled || state === "loading"}>{state === "loading" ? <span className="spinner" /> : "Uygula"}</button>
              </div>
              <p id="promo-help" className={state === "error" || serverError ? "error" : "hint"} role={state === "error" || serverError ? "alert" : undefined} style={{ fontSize: ".8rem", marginTop: 6, color: state === "error" || serverError ? "var(--red)" : "var(--text-mute)" }}>
                {!enabled ? "Promosyon kodları henüz tanımlanmadı. Kampanya kuralları onaylandığında bu alan etkinleşecek." : state === "error" ? msg : serverError ?? "İndirim tutarı kodunuz doğrulandıktan sonra gösterilir."}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
