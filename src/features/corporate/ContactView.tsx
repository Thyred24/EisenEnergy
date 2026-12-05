"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { PageHero } from "@/components/PageHero";
import { Field, Honeypot, describedBy } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";
import { contactTopics } from "@/lib/services/contact";
import { siteConfig } from "@/lib/config";
import { getProduct } from "@/content/products";

const topicFromQuery: Record<string, string> = { "urun-teklifi": "Ürün teklifi", proje: "Proje görüşmesi", siparis: "Sipariş", "is-birligi": "İş birliği" };

export function ContactView({ topic: qTopic, product: qProduct }: { topic?: string; product?: string }) {
  const product = qProduct ? getProduct(qProduct) : null;
  const [form, setForm] = useState({
    topic: (qTopic && topicFromQuery[qTopic]) || (product ? "Ürün teklifi" : "Genel bilgi"),
    name: "", company: "", email: "", phone: "",
    message: product ? `${product.name} için teklif almak istiyorum.\n\nAdet / kullanım alanı: ` : "",
    consent: false, website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => { const n = { ...e }; delete n[k as string]; return n; }); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = "Ad soyad giriniz.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errs.email = "Geçerli bir e-posta adresi giriniz.";
    if (form.message.trim().length < 10) errs.message = "Mesajınız en az 10 karakter olmalı.";
    if (!form.consent) errs.consent = "Devam etmek için aydınlatma metnini onaylayınız.";
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById(Object.keys(errs)[0])?.focus(); return; }
    setState("loading");
    const r = await postJson("/api/contact", { ...form, productSlug: product?.slug });
    if (r.ok) { setState("done"); return; }
    setState("error"); setMsg(r.error ?? ""); if (r.fieldErrors) setErrors(r.fieldErrors);
  }

  return (
    <>
      <PageHero eyebrow="İletişim" title={<><span className="metal">Projenizi</span> <span className="accent">konuşalım.</span></>} crumbs={[{ label: "İletişim" }]}
        lead="Ürünler, özel projeler veya iş birlikleri için bize yazın. Mesajınız ilgili ekibe iletilir." />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container checkout">
          <div className="form-section" style={{ position: "relative" }}>
            {state === "done" ? (
              <div className="stack" style={{ textAlign: "center", padding: "32px 0" }} role="status">
                <div className="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></div>
                <h2 className="h3">Mesajınız alındı</h2>
                <p className="muted">En kısa sürede {form.email} adresinden size dönüş yapacağız.</p>
                <div><Link href="/" className="btn btn--ghost">Ana sayfaya dön</Link></div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="form-grid">
                <Honeypot value={form.website} onChange={(v) => set("website", v)} />
                <Field id="topic" label="Konu" className="span-2">
                  <select id="topic" className="select" value={form.topic} onChange={(e) => set("topic", e.target.value)}>
                    {contactTopics.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                {product && <div className="notice span-2"><Icon name="box" /><span>Ürün: <strong>{product.name}</strong></span></div>}
                <Field id="name" label="Ad soyad" required error={errors.name}>
                  <input id="name" className="input" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} aria-describedby={describedBy("name", errors.name)} />
                </Field>
                <Field id="company" label="Firma">
                  <input id="company" className="input" autoComplete="organization" value={form.company} onChange={(e) => set("company", e.target.value)} />
                </Field>
                <Field id="email" label="E-posta" required error={errors.email}>
                  <input id="email" type="email" className="input" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} aria-describedby={describedBy("email", errors.email)} />
                </Field>
                <Field id="phone" label="Telefon" error={errors.phone}>
                  <input id="phone" type="tel" className="input" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} />
                </Field>
                <Field id="message" label="Mesajınız" required error={errors.message} className="span-2">
                  <textarea id="message" className="textarea" rows={6} value={form.message} onChange={(e) => set("message", e.target.value)} aria-invalid={!!errors.message} aria-describedby={describedBy("message", errors.message)} />
                </Field>
                <div className="span-2 field">
                  <label className="check" htmlFor="consent">
                    <input id="consent" type="checkbox" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} aria-invalid={!!errors.consent} />
                    <span><Link href="/yasal/kvkk-aydinlatma-metni" target="_blank">KVKK Aydınlatma Metni</Link>’ni okudum; iletişim talebim kapsamında kişisel verilerimin işlenmesini kabul ediyorum.</span>
                  </label>
                  {errors.consent && <span className="error" role="alert">{errors.consent}</span>}
                </div>
                {state === "error" && <div className="notice notice--red span-2" role="alert"><Icon name="alert" /><span>{msg}</span></div>}
                <div className="span-2">
                  <button type="submit" className="btn btn--primary btn--lg" disabled={state === "loading"}>
                    {state === "loading" ? <><span className="spinner" /> Gönderiliyor…</> : <>Mesajı gönder <Icon name="arrowRight" /></>}
                  </button>
                </div>
              </form>
            )}
          </div>
          <aside className="summary stack">
            <div className="card card--pad stack">
              <span className="eyebrow">Doğrudan iletişim</span>
              <a href={`mailto:${siteConfig.email}`} className="row" style={{ gap: 12, fontSize: "1.05rem", color: "var(--text-strong)" }}><span className="icon-badge"><Icon name="mail" /></span>{siteConfig.email}</a>
              {siteConfig.phone && <p>{siteConfig.phone}</p>}
              {siteConfig.address && <p className="muted">{siteConfig.address}</p>}
              {!siteConfig.phone && <p className="muted" style={{ fontSize: ".85rem" }}>Telefon ve adres bilgileri onaylandığında eklenecektir.</p>}
            </div>
            <div className="card card--pad stack">
              <span className="eyebrow">Özel proje mi?</span>
              <p className="muted">Proje oluşturucu ile ihtiyacınızı yapılandırılmış biçimde iletmek, değerlendirmeyi hızlandırır.</p>
              <Link href="/proje-olustur" className="btn btn--ghost">Proje oluştur <Icon name="arrowRight" /></Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
