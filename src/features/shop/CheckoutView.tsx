"use client";
import { Link, useI18n, useLocaleRouter } from "@/i18n/client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { maskEmail } from "@/lib/format";
import { useCart } from "./cart";
import { OrderSummary } from "./CartPageView";
import { PageHero } from "@/components/PageHero";
import { Field, Honeypot } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";

type Addr = { line: string; district: string; city: string; postalCode: string; country: string };
const emptyAddr: Addr = { line: "", district: "", city: "", postalCode: "", country: "" };

type OrderVerify = { id: string | null; status: "pending" | "send_failed" | "not_configured"; delivery?: "sent" | "test"; ttlMinutes: number; resendAfter: number; message?: string };

export function CheckoutView({ payment, promoEnabled = false, verifyEmail = false }: { payment: { mode: "test" | "live" | "unavailable"; label: string }; promoEnabled?: boolean; verifyEmail?: boolean }) {
  const router = useLocaleRouter();
  const { m, fmt, locale, price: formatPrice } = useI18n();
  const s = m.shop;
  const f = m.forms;
  const { lines, subtotal, hasUnbuyable, clear, ready } = useCart();
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", company: "", taxId: "" });
  const [shipping, setShipping] = useState<Addr>({ ...emptyAddr, country: s.defaultCountry });
  const [billingSame, setBillingSame] = useState(true);
  const [billing, setBilling] = useState<Addr>({ ...emptyAddr, country: s.defaultCountry });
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
    if (customer.name.trim().length < 2) e["customer.name"] = f.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customer.email.trim())) e["customer.email"] = f.email;
    if (!/^[+()\d\s-]{7,20}$/.test(customer.phone.trim())) e["customer.phone"] = f.phone;
    if (shipping.line.trim().length < 5) e["shipping.line"] = f.address;
    if (shipping.city.trim().length < 2) e["shipping.city"] = f.city;
    if (!billingSame) {
      if (billing.line.trim().length < 5) e["billing.line"] = f.address;
      if (billing.city.trim().length < 2) e["billing.city"] = f.city;
    }
    if (!consents.kvkk) e["consents.kvkk"] = f.kvkk;
    if (!consents.distanceSales) e["consents.distanceSales"] = f.distanceSales;
    return e;
  }

  // ── Ödeme öncesi e-posta doğrulaması ──
  const [ov, setOv] = useState<OrderVerify | null>(null);
  const [ovEmail, setOvEmail] = useState("");
  const [ovCode, setOvCode] = useState("");
  const [ovErr, setOvErr] = useState("");
  const [ovBusy, setOvBusy] = useState<"" | "sending" | "verifying">("");
  const [ovWait, setOvWait] = useState(0);
  const ovRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ovWait <= 0) return; const t = window.setTimeout(() => setOvWait((w) => w - 1), 1000); return () => window.clearTimeout(t); }, [ovWait]);
  // Adres değişirse doğrulama sıfırlanır (kod başka adrese gitmiş olur)
  useEffect(() => { if (ov && ovEmail && customer.email.trim().toLowerCase() !== ovEmail) { setOv(null); setOvCode(""); setOvErr(""); } }, [customer.email, ov, ovEmail]);

  async function sendCode() {
    setOvBusy("sending"); setOvErr("");
    const email = customer.email.trim().toLowerCase();
    const r = await postJson<OrderVerify>("/api/orders/verify", { email, name: customer.name, verificationId: ov?.id ?? undefined }, locale);
    setOvBusy("");
    if (r.ok && r.data) {
      setOv(r.data); setOvEmail(email); setOvWait(r.data.resendAfter); setOvCode("");
      if (r.data.status === "not_configured") { await placeOrder(undefined); return; }
      if (r.data.status === "send_failed") setOvErr(r.data.message ?? s.orderFailed);
      setTimeout(() => ovRef.current?.focus(), 50);
      return;
    }
    setOvErr(r.error ?? s.orderFailed);
    const sec = r.error?.match(/(\d+)\s*(saniye|seconds|Sekunden)/); if (sec) setOvWait(Number(sec[1]));
  }

  async function verifyAndOrder() {
    const c = ovCode.replace(/\D/g, "");
    if (c.length !== 6 || !ov?.id) { setOvErr(s.ovInvalid); ovRef.current?.focus(); return; }
    setOvBusy("verifying"); setOvErr("");
    const r = await postJson<{ verified: true }>("/api/orders/verify/confirm", { verificationId: ov.id, code: c }, locale);
    setOvBusy("");
    if (!r.ok) { setOvErr(r.error ?? s.orderFailed); setOvCode(""); ovRef.current?.focus(); return; }
    await placeOrder(ov.id);
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(Object.keys(e)[0].replace(".", "-"))?.focus();
      setMsg(f.checkFields); setState("error");
      return;
    }
    setMsg(""); setState("idle");
    if (verifyEmail) {
      if (!ov || ov.status === "send_failed") { await sendCode(); return; }
      if (ov.status === "pending") { await verifyAndOrder(); return; }
    }
    await placeOrder(undefined);
  }

  async function placeOrder(verificationId: string | undefined) {
    setState("loading"); setMsg("");
    const r = await postJson<{ number: string; email: string; paymentMode: string }>("/api/orders", {
      items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
      customer, shippingAddress: shipping, billingSame, billingAddress: billingSame ? undefined : billing, customerNote: note, consents, website, promoCode: promoApplied?.code, verificationId,
    }, locale);
    if (r.ok && r.data) {
      try { sessionStorage.setItem("ee_last_order", JSON.stringify(r.data)); } catch { /* yok say */ }
      clear();
      router.push(`/siparis-tamamlandi?no=${encodeURIComponent(r.data.number)}`);
      return;
    }
    setState("error"); setMsg(r.error ?? s.orderFailed); if (r.fieldErrors) setErrors(r.fieldErrors);
    // Doğrulama geçersiz/eskimişse yeniden kod isteme durumuna dön
    if (r.fieldErrors?.verification) { setOv(null); setOvCode(""); }
  }

  const ovPanel = verifyEmail && ov && ov.status !== "not_configured" && (
    <div className="order-verify stack-sm" role="group" aria-labelledby="ov-title">
      <strong id="ov-title" style={{ color: "var(--text-strong)" }}><Icon name="mail" width={16} height={16} style={{ display: "inline", verticalAlign: "-3px" }} /> {s.ovTitle}</strong>
      {ov.status === "pending" && <p className="muted" style={{ fontSize: ".85rem" }}>{fmt(s.ovSent, { email: maskEmail(ovEmail), min: ov.ttlMinutes })}</p>}
      {ov.delivery === "test" && <p style={{ fontSize: ".8rem", color: "var(--amber)" }}>{s.ovTest}</p>}
      {ov.status === "pending" && (
        <div className="field">
          <label htmlFor="ov-code">{s.ovCode}</label>
          <input ref={ovRef} id="ov-code" className="input mono verify-input" style={{ maxWidth: "100%" }} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6}
            value={ovCode} onChange={(e) => { setOvCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setOvErr(""); }} aria-invalid={!!ovErr || undefined} aria-describedby={ovErr ? "ov-err" : undefined} />
        </div>
      )}
      {ovErr && <span id="ov-err" className="error" role="alert" style={{ color: "var(--red)", fontSize: ".82rem" }}>{ovErr}</span>}
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn btn--ghost btn--sm" onClick={sendCode} disabled={!!ovBusy || ovWait > 0}>{ovBusy === "sending" ? <><span className="spinner" /> {s.ovSending}</> : ovWait > 0 ? fmt(s.ovResendIn, { s: ovWait }) : s.ovResend}</button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => { setOv(null); setOvCode(""); document.getElementById("customer-email")?.focus(); }}>{s.ovChange}</button>
      </div>
      {ov.status === "pending" && <p className="muted" style={{ fontSize: ".78rem" }}>{s.ovNoMail}</p>}
    </div>
  );

  const addrFields = (prefix: "shipping" | "billing", v: Addr, set: (a: Addr) => void) => (
    <div className="form-grid">
      <Field id={`${prefix}-line`} label={s.address} required error={errors[`${prefix}.line`]} className="span-2">
        <textarea id={`${prefix}-line`} className="textarea" rows={2} style={{ minHeight: 80 }} autoComplete={`${prefix === "shipping" ? "shipping" : "billing"} street-address`} value={v.line} onChange={(e) => { set({ ...v, line: e.target.value }); clearErr(`${prefix}.line`); }} aria-invalid={!!errors[`${prefix}.line`]} />
      </Field>
      <Field id={`${prefix}-district`} label={s.district}><input id={`${prefix}-district`} className="input" value={v.district} onChange={(e) => set({ ...v, district: e.target.value })} /></Field>
      <Field id={`${prefix}-city`} label={s.city} required error={errors[`${prefix}.city`]}>
        <input id={`${prefix}-city`} className="input" autoComplete={`${prefix === "shipping" ? "shipping" : "billing"} address-level1`} value={v.city} onChange={(e) => { set({ ...v, city: e.target.value }); clearErr(`${prefix}.city`); }} aria-invalid={!!errors[`${prefix}.city`]} />
      </Field>
      <Field id={`${prefix}-postal`} label={s.postal}><input id={`${prefix}-postal`} className="input" inputMode="numeric" autoComplete={`${prefix === "shipping" ? "shipping" : "billing"} postal-code`} value={v.postalCode} onChange={(e) => set({ ...v, postalCode: e.target.value })} /></Field>
      <Field id={`${prefix}-country`} label={s.country}><input id={`${prefix}-country`} className="input" value={v.country} onChange={(e) => set({ ...v, country: e.target.value })} /></Field>
    </div>
  );

  const purchasable = lines.filter((l) => l.product.pricing.mode === "price");

  return (
    <>
      <PageHero eyebrow={s.secureCheckout} title={s.guestCheckout} crumbs={[{ href: "/sepet", label: s.cartAria }, { label: s.checkoutCrumb }]} lead={s.checkoutLead}>
        {payment.mode === "test" && <div className="badge badge--amber" style={{ marginTop: 18, height: "auto", padding: "6px 12px", whiteSpace: "normal" }} role="note"><span className="dot" /> {s.testBadge}</div>}
      </PageHero>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container">
          {!ready ? <div className="skeleton" style={{ height: 320 }} /> : purchasable.length === 0 ? (
            <div className="empty">
              <span className="icon-badge"><Icon name="cart" /></span>
              <strong>{s.noItemsTitle}</strong>
              <p>{s.noItemsText}</p>
              <Link href="/urunler" className="btn btn--primary">{s.browseProducts}</Link>
            </div>
          ) : hasUnbuyable ? (
            <div className="empty">
              <span className="icon-badge" style={{ color: "var(--amber)" }}><Icon name="alert" /></span>
              <strong>{s.reviewTitle}</strong>
              <p>{s.reviewText}</p>
              <Link href="/sepet" className="btn btn--primary">{s.backToCart}</Link>
            </div>
          ) : (
            <form className="checkout" onSubmit={submit} noValidate>
              <div style={{ position: "relative" }}>
                <Honeypot value={website} onChange={setWebsite} />
                <div className="form-section">
                  <h2><span>1</span> {s.stepContact}</h2>
                  <div className="form-grid">
                    <Field id="customer-name" label={s.name} required error={errors["customer.name"]}>
                      <input id="customer-name" className="input" autoComplete="name" value={customer.name} onChange={(e) => { setCustomer({ ...customer, name: e.target.value }); clearErr("customer.name"); }} aria-invalid={!!errors["customer.name"]} />
                    </Field>
                    <Field id="customer-email" label={s.email} required error={errors["customer.email"]} hint={s.emailHint}>
                      <input id="customer-email" type="email" className="input" autoComplete="email" value={customer.email} onChange={(e) => { setCustomer({ ...customer, email: e.target.value }); clearErr("customer.email"); }} aria-invalid={!!errors["customer.email"]} />
                    </Field>
                    <Field id="customer-phone" label={s.phone} required error={errors["customer.phone"]}>
                      <input id="customer-phone" type="tel" className="input" autoComplete="tel" value={customer.phone} onChange={(e) => { setCustomer({ ...customer, phone: e.target.value }); clearErr("customer.phone"); }} aria-invalid={!!errors["customer.phone"]} />
                    </Field>
                    <Field id="customer-company" label={s.companyOpt}>
                      <input id="customer-company" className="input" autoComplete="organization" value={customer.company} onChange={(e) => setCustomer({ ...customer, company: e.target.value })} />
                    </Field>
                  </div>
                </div>
                <div className="form-section">
                  <h2><span>2</span> {s.stepShipping}</h2>
                  {addrFields("shipping", shipping, setShipping)}
                </div>
                <div className="form-section">
                  <h2><span>3</span> {s.stepBilling}</h2>
                  <label className="check" htmlFor="billingSame"><input id="billingSame" type="checkbox" checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} /><span>{s.billingSame}</span></label>
                  {!billingSame && <div style={{ marginTop: 18 }}>{addrFields("billing", billing, setBilling)}</div>}
                  <div className="form-grid" style={{ marginTop: 18 }}>
                    <Field id="taxId" label={s.taxId} hint={s.taxIdHint}>
                      <input id="taxId" className="input" inputMode="numeric" value={customer.taxId} onChange={(e) => setCustomer({ ...customer, taxId: e.target.value })} />
                    </Field>
                    <Field id="note" label={s.note}><input id="note" className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
                  </div>
                </div>
                <div className="form-section">
                  <h2><span>4</span> {s.stepPayment}</h2>
                  {payment.mode === "test" && (
                    <div className="notice notice--amber"><Icon name="info" /><span><strong>{s.testPaymentTitle}</strong> {s.testPayment}</span></div>
                  )}
                  {payment.mode === "unavailable" && (
                    <div className="notice notice--red"><Icon name="alert" /><span>{payment.label}. {s.unavailable}</span></div>
                  )}
                  {payment.mode === "live" && <div className="notice"><Icon name="lock" /><span>{payment.label}</span></div>}
                  <div className="stack" style={{ marginTop: 18 }}>
                    <label className="check" htmlFor="consents-kvkk">
                      <input id="consents-kvkk" type="checkbox" checked={consents.kvkk} onChange={(e) => { setConsents({ ...consents, kvkk: e.target.checked }); clearErr("consents.kvkk"); }} aria-invalid={!!errors["consents.kvkk"]} />
                      <span><Link href="/yasal/kvkk-aydinlatma-metni" target="_blank">{s.kvkkA}</Link>{s.kvkkB}</span>
                    </label>
                    {errors["consents.kvkk"] && <span className="error" role="alert" style={{ color: "var(--red)", fontSize: ".8rem" }}>{errors["consents.kvkk"]}</span>}
                    <label className="check" htmlFor="consents-distanceSales">
                      <input id="consents-distanceSales" type="checkbox" checked={consents.distanceSales} onChange={(e) => { setConsents({ ...consents, distanceSales: e.target.checked }); clearErr("consents.distanceSales"); }} aria-invalid={!!errors["consents.distanceSales"]} />
                      <span><Link href="/yasal/mesafeli-satis-sozlesmesi" target="_blank">{s.distanceA}</Link>{s.distanceB}</span>
                    </label>
                    {errors["consents.distanceSales"] && <span className="error" role="alert" style={{ color: "var(--red)", fontSize: ".8rem" }}>{errors["consents.distanceSales"]}</span>}
                  </div>
                </div>
              </div>
              <OrderSummary discount={promoApplied} promo={<PromoField enabled={promoEnabled} items={lines.map((l) => ({ productId: l.productId, qty: l.qty }))} applied={promoApplied} onApply={setPromoApplied} serverError={errors.promoCode} />} cta={
                <>
                  {state === "error" && msg && <div className="notice notice--red" role="alert" style={{ marginBottom: 12 }}><Icon name="alert" /><span>{msg}</span></div>}
                  {ovPanel}
                  {verifyEmail && !ov && <p className="muted" style={{ fontSize: ".8rem", marginBottom: 10 }}><Icon name="shield" width={14} height={14} style={{ display: "inline", verticalAlign: "-2px" }} /> {s.ovStep}</p>}
                  {ov?.status === "not_configured" && <p style={{ fontSize: ".8rem", color: "var(--amber)", marginBottom: 10 }}>{s.ovNotConfigured}</p>}
                  <button type="submit" className="btn btn--primary btn--lg btn--block" disabled={state === "loading" || !!ovBusy || payment.mode === "unavailable" || (ov?.status === "pending" && ovCode.length !== 6)}>
                    {state === "loading" ? <><span className="spinner" /> {s.creating}</>
                      : ovBusy === "sending" ? <><span className="spinner" /> {s.ovSending}</>
                      : ovBusy === "verifying" ? <><span className="spinner" /> {s.ovVerifying}</>
                      : verifyEmail && (!ov || ov.status === "send_failed") ? <><Icon name="mail" /> {s.ovSendCode}</>
                      : verifyEmail && ov?.status === "pending" ? <><Icon name="check" /> {s.ovVerifyOrder}</>
                      : payment.mode === "test" ? <>{s.createTest}</> : <>{fmt(s.complete, { total: formatPrice(Math.max(0, subtotal - (promoApplied?.amount ?? 0))) })}</>}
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
  const { m, fmt, locale } = useI18n();
  const s = m.shop;
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function apply() {
    if (!code.trim()) { setState("error"); setMsg(s.promoEnter); return; }
    setState("loading"); setMsg("");
    const r = await postJson<{ code: string; discount: number; label: string }>("/api/promo", { code, items }, locale);
    if (r.ok && r.data) { onApply({ code: r.data.code, amount: r.data.discount, label: r.data.label }); setState("idle"); setCode(""); }
    else { setState("error"); setMsg(r.error ?? s.promoFailed); }
  }

  return (
    <div className="promo">
      {applied ? (
        <div className="promo-applied" role="status">
          <span><strong className="mono">{applied.code}</strong> {s.promoApplied} · {applied.label}</span>
          <button type="button" className="btn btn--quiet btn--sm" onClick={() => onApply(null)} aria-label={fmt(s.promoRemoveAria, { code: applied.code })}>{s.remove}</button>
        </div>
      ) : (
        <>
          <button type="button" className="promo-toggle" aria-expanded={open} aria-controls="promo-panel" onClick={() => setOpen((v) => !v)}><Icon name="plus" /> {s.promoToggle}</button>
          {open && (
            <div id="promo-panel">
              <label htmlFor="promo-code" className="sr-only">{s.promoLabel}</label>
              <div className="promo-row">
                <input id="promo-code" className="input mono" autoComplete="off" spellCheck={false} maxLength={32} placeholder={enabled ? s.promoPh : s.promoPhOff} value={code} disabled={!enabled}
                  onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void apply(); } }}
                  aria-invalid={state === "error" || !!serverError || undefined} aria-describedby="promo-help" />
                <button type="button" className="btn btn--ghost btn--sm" onClick={apply} disabled={!enabled || state === "loading"}>{state === "loading" ? <span className="spinner" /> : s.apply}</button>
              </div>
              <p id="promo-help" className={state === "error" || serverError ? "error" : "hint"} role={state === "error" || serverError ? "alert" : undefined} style={{ fontSize: ".8rem", marginTop: 6, color: state === "error" || serverError ? "var(--red)" : "var(--text-mute)" }}>
                {!enabled ? s.promoOff : state === "error" ? msg : serverError ?? s.promoHint}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
