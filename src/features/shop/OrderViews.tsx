"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { PageHero } from "@/components/PageHero";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";
import { formatDate, formatPrice, maskEmail } from "@/lib/format";
import { orderStatuses, paymentStatuses } from "@/lib/store/types";

export function OrderCompleteView({ number }: { number?: string }) {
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
          <strong>Görüntülenecek sipariş yok</strong>
          <p>Sipariş durumunuzu sipariş numaranız ve e-posta adresinizle sorgulayabilirsiniz.</p>
          <Link href="/siparis-takip" className="btn btn--primary">Sipariş takip</Link>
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
              <span className="eyebrow" style={{ justifyContent: "center" }}>Test modu</span>
              <h1 className="h1">Test siparişi kaydedildi.</h1>
              <p className="lead" style={{ margin: "0 auto" }}>Ödeme alınmadı. Bu kayıt gerçek bir satın alma değildir ve teslimat başlatılmaz; ödeme altyapısı bağlandığında gerçek sipariş akışı devreye girecektir.</p>
            </>
          ) : (
            <>
              <span className="eyebrow" style={{ justifyContent: "center" }}>Sipariş alındı</span>
              <h1 className="h1">Teşekkürler, siparişiniz oluşturuldu.</h1>
              {info && <p className="lead" style={{ margin: "0 auto" }}>Sipariş özetiniz {maskEmail(info.email)} adresine gönderilecek.</p>}
            </>
          )}
        </div>
        <div>
          <div className="order-no">{no}
            <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => { navigator.clipboard?.writeText(no).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => undefined); }} aria-label="Sipariş numarasını kopyala"><Icon name={copied ? "check" : "doc"} /></button>
          </div>
          <p className="muted" style={{ fontSize: ".85rem", marginTop: 10 }}>Bu numarayı saklayın; siparişinizi takip etmek için gereklidir.</p>
        </div>
        {isTest && (
          <div className="notice notice--amber" style={{ textAlign: "left" }}><Icon name="info" /><span><strong>Test kaydı:</strong> Ödeme sağlayıcısı bağlanmadığı için tahsilat yapılmamıştır. Kayıt, yönetim panelinde “test” olarak görünür.</span></div>
        )}
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/siparis-takip" className="btn btn--ghost">Sipariş takip</Link>
          <Link href="/urunler" className="btn btn--primary">Alışverişe devam et</Link>
        </div>
      </div>
    </section>
  );
}

interface TrackData {
  number: string; createdAt: string; status: string; paymentStatus: string; paymentMode: string;
  items: { name: string; qty: number }[]; currency: string; subtotal: number; shippingNote: string; history: { at: string; action: string }[];
}

export function OrderTrackView() {
  const [number, setNumber] = useState("");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  const [data, setData] = useState<TrackData | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!number.trim() || !email.trim()) { setErr("Sipariş numarası ve e-posta adresini giriniz."); setState("error"); return; }
    setState("loading"); setErr(""); setData(null);
    const r = await postJson<TrackData>("/api/orders/track", { number, email });
    if (r.ok && r.data) { setData(r.data); setState("idle"); } else { setErr(r.error ?? "Sorgu başarısız."); setState("error"); }
  }

  const steps = orderStatuses.filter((s) => s.value !== "cancelled");
  const idx = data ? steps.findIndex((s) => s.value === data.status) : -1;

  return (
    <>
      <PageHero eyebrow="Destek" title="Sipariş takip" crumbs={[{ label: "Sipariş takip" }]} lead="Hesap gerekmez. Sipariş numaranızı ve siparişte kullandığınız e-posta adresini girin." />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container container--narrow stack-lg">
          <form className="form-section form-grid" onSubmit={submit} noValidate>
            <Field id="track-no" label="Sipariş numarası" required><input id="track-no" className="input mono" placeholder="EE-S-…" value={number} onChange={(e) => setNumber(e.target.value)} autoComplete="off" /></Field>
            <Field id="track-email" label="E-posta" required><input id="track-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
            {state === "error" && <div className="notice notice--red span-2" role="alert"><Icon name="alert" /><span>{err}</span></div>}
            <div className="span-2"><button className="btn btn--primary" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> Sorgulanıyor…</> : <>Sorgula <Icon name="search" /></>}</button></div>
          </form>
          {data && (
            <div className="card card--pad stack" aria-live="polite">
              <div className="row row--between">
                <div><span className="eyebrow">Sipariş</span><div className="mono" style={{ fontSize: "1.1rem", color: "var(--text-strong)", marginTop: 6 }}>{data.number}</div></div>
                <div className="row">
                  {data.paymentMode === "test" && <span className="badge badge--amber">Test siparişi</span>}
                  <span className="badge">{paymentStatuses.find((p) => p.value === data.paymentStatus)?.label}</span>
                </div>
              </div>
              {data.status === "cancelled" ? <div className="notice notice--red"><Icon name="alert" /><span>Bu sipariş iptal edilmiştir.</span></div> : (
                <div className="grid-4" style={{ gap: 8 }}>
                  {steps.map((s, i) => (
                    <div key={s.value} className="result-tile" style={{ padding: 12, borderColor: i <= idx ? "var(--green)" : undefined, opacity: i <= idx ? 1 : 0.55 }}>
                      <small>Adım {i + 1}</small><b style={{ fontSize: ".95rem" }}>{s.label}</b>
                    </div>
                  ))}
                </div>
              )}
              <div className="grid-2">
                <div>
                  <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 8 }}>Ürünler</h3>
                  {data.items.map((i) => <div key={i.name} className="summary-row"><span>{i.name}</span><span className="mono">× {i.qty}</span></div>)}
                  <div className="summary-row summary-total"><span>Ara toplam</span><strong>{formatPrice(data.subtotal, data.currency)}</strong></div>
                  <p style={{ fontSize: ".78rem", color: "var(--text-mute)" }}>{data.shippingNote}</p>
                </div>
                <div>
                  <h3 className="h3" style={{ fontSize: "1rem", marginBottom: 12 }}>Geçmiş</h3>
                  <ol className="timeline">{data.history.map((h) => <li key={h.at + h.action}><time dateTime={h.at}>{formatDate(h.at, true)}</time>{h.action}</li>)}</ol>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
