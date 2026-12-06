"use client";
import { Link, useI18n } from "@/i18n/client";
import { useEffect, useState, type FormEvent } from "react";
import { PageHero } from "@/components/PageHero";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";
import { maskEmail } from "@/lib/format";
import { orderStatuses, type OrderStatus, type PaymentStatus } from "@/lib/store/types";
import { getProduct } from "@/content/products";

export function OrderCompleteView({ number }: { number?: string }) {
  const { m, fmt } = useI18n();
  const s = m.shop;
  const [info, setInfo] = useState<{ number: string; email: string; paymentMode: string } | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("ee_last_order");
      if (raw) { const o = JSON.parse(raw); if (!number || o.number === number) setInfo(o); }
    } catch { /* yok say */ }
  }, [number]);
  const no = info?.number ?? number;
  // Ödeme modu bilinmiyorsa güvenli taraf: test kabul edilir (gerçek sipariş izlenimi verilmez)
  const isTest = (info?.paymentMode ?? "test") === "test";
  if (!no) {
    return (
      <section className="section" style={{ paddingTop: "calc(var(--header-h) + 80px)" }}>
        <div className="container container--narrow empty">
          <span className="icon-badge"><Icon name="info" /></span>
          <strong>{s.noOrderTitle}</strong>
          <p>{s.noOrderText}</p>
          <Link href="/siparis-takip" className="btn btn--primary">{s.orderTrack}</Link>
        </div>
      </section>
    );
  }
  return (
    <section className="section" style={{ paddingTop: "calc(var(--header-h) + 72px)" }}>
      <div className="container container--narrow stack-lg" style={{ textAlign: "center" }} role="status">
        <div className="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></div>
        <div className="stack">
          {isTest ? (
            <>
              <span className="eyebrow" style={{ justifyContent: "center" }}>{s.testMode}</span>
              <h1 className="h1">{s.testSavedTitle}</h1>
              <p className="lead" style={{ margin: "0 auto" }}>{s.testSavedText}</p>
            </>
          ) : (
            <>
              <span className="eyebrow" style={{ justifyContent: "center" }}>{s.orderReceived}</span>
              <h1 className="h1">{s.thanks}</h1>
              {info && <p className="lead" style={{ margin: "0 auto" }}>{fmt(s.summaryTo, { email: maskEmail(info.email) })}</p>}
            </>
          )}
        </div>
        <div>
          <div className="order-no">{no}
            <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => { navigator.clipboard?.writeText(no).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => undefined); }} aria-label={s.copyNo}><Icon name={copied ? "check" : "doc"} /></button>
          </div>
          <p className="muted" style={{ fontSize: ".85rem", marginTop: 10 }}>{s.keepNo}</p>
        </div>
        {isTest && (
          <div className="notice notice--amber" style={{ textAlign: "left" }}><Icon name="info" /><span><strong>{s.testRecordTitle}</strong> {s.testRecord}</span></div>
        )}
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/siparis-takip" className="btn btn--ghost">{s.orderTrack}</Link>
          <Link href="/urunler" className="btn btn--primary">{s.continueShopping}</Link>
        </div>
      </div>
    </section>
  );
}

interface TrackData {
  number: string; createdAt: string; status: OrderStatus; paymentStatus: PaymentStatus; paymentMode: string;
  items: { name: string; slug?: string; qty: number }[]; currency: string; subtotal: number; shippingNote: string;
  history: { at: string; code?: string; value?: string; action: string }[];
}

export function OrderTrackView() {
  const { m, fmt, locale, price, date } = useI18n();
  const s = m.shop;
  const st = m.status;
  /** Geçmiş olayının metni: dil bağımsız anahtardan, ziyaretçinin dilinde */
  const eventText = (h: TrackData["history"][number]) => {
    if (h.code === "order.created") return st.orderEvents.created;
    if (h.code === "order.created_test") return st.orderEvents.created_test;
    if (h.code === "order.status" && h.value && h.value in st.order) return fmt(st.orderEvents.status, { v: st.order[h.value as OrderStatus] });
    return h.action;
  };
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  const [data, setData] = useState<TrackData | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!number.trim() || !email.trim()) { setErr(s.trackMissing); setState("error"); return; }
    setState("loading"); setErr(""); setData(null);
    const r = await postJson<TrackData>("/api/orders/track", { number, email }, locale);
    if (r.ok && r.data) { setData(r.data); setState("idle"); } else { setErr(r.error ?? s.trackFailed); setState("error"); }
  }

  const steps = orderStatuses.filter((s) => s.value !== "cancelled");
  const idx = data ? steps.findIndex((s) => s.value === data.status) : -1;

  return (
    <>
      <PageHero eyebrow={s.support} title={s.orderTrack} crumbs={[{ label: s.orderTrack }]} lead={s.trackLead} />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container container--narrow stack-lg">
          <form className="form-section form-grid" onSubmit={submit} noValidate>
            <Field id="track-no" label={s.orderNo} required><input id="track-no" className="input mono" placeholder="EE-S-…" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" /></Field>
            <Field id="track-email" label={s.email} required><input id="track-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
            {state === "error" && <div className="notice notice--red span-2" role="alert"><Icon name="alert" /><span>{err}</span></div>}
            <div className="span-2"><button className="btn btn--primary" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> {s.querying}</> : <>{s.query} <Icon name="search" /></>}</button></div>
          </form>
          {data && (
            <div className="card card--pad stack" aria-live="polite">
              <div className="row row--between">
                <div><span className="eyebrow">{s.order}</span><div className="mono" style={{ fontSize: "1.1rem", color: "var(--text-strong)", marginTop: 6 }}>{data.number}</div></div>
                <div className="row">
                  {data.paymentMode === "test" && <span className="badge badge--amber">{s.testOrder}</span>}
                  <span className="badge">{st.payment[data.paymentStatus]}</span>
                </div>
              </div>
              {data.status === "cancelled" ? <div className="notice notice--red"><Icon name="alert" /><span>{s.cancelled}</span></div> : (
                <div className="grid-4" style={{ gap: 8 }}>
                  {steps.map((x, i) => (
                    <div key={x.value} className="result-tile" style={{ padding: 12, borderColor: i <= idx ? "var(--green)" : undefined, opacity: i <= idx ? 1 : 0.55 }}>
                      <small>{fmt(s.step, { n: i + 1 })}</small><b style={{ fontSize: ".95rem" }}>{st.order[x.value]}</b>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid-2">
                <div>
                  <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 8 }}>{s.products}</h3>
                  {data.items.map((i) => <div key={i.name} className="summary-row"><span>{(i.slug && getProduct(i.slug, locale)?.name) || i.name}</span><span className="mono">× {i.qty}</span></div>)}
                  <div className="summary-row summary-total"><span>{s.subtotal}</span><strong>{price(data.subtotal, data.currency)}</strong></div>
                  <p style={{ fontSize: ".78rem", color: "var(--text-mute)" }}>{data.shippingNote}</p>
                </div>
                <div>
                  <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 12 }}>{s.history}</h3>
                  <ol className="timeline">{data.history.map((h) => <li key={h.at + h.action}><time dateTime={h.at}>{date(h.at, true)}</time>{eventText(h)}</li>)}</ol>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
