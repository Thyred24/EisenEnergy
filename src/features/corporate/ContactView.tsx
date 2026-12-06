"use client";
import { useState, type FormEvent } from "react";
import { Link, useI18n } from "@/i18n/client";
import { PageHero } from "@/components/PageHero";
import { Field, Honeypot, describedBy } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";
import { contactTopics, type ContactTopic } from "@/lib/contactTopics";
import { siteConfig } from "@/lib/config";
import { getProduct } from "@/content/products";

const topicFromQuery: Record<string, ContactTopic> = { "urun-teklifi": "quote", proje: "project", siparis: "order", "is-birligi": "partnership" };

export function ContactView({ topic: qTopic, product: qProduct }: { topic?: string; product?: string }) {
  const { m, fmt, locale } = useI18n();
  const t = m.contact;
  const product = qProduct ? getProduct(qProduct, locale) : null;
  const [form, setForm] = useState({
    topic: ((qTopic && topicFromQuery[qTopic]) || (product ? "quote" : "general")) as ContactTopic,
    name: "", company: "", email: "", phone: "",
    message: product ? fmt(t.quotePrefill, { product: product.name }) : "",
    consent: false, website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => { const n = { ...e }; delete n[k as string]; return n; }); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (form.name.trim().length < 2) errs.name = m.forms.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errs.email = m.forms.email;
    if (form.message.trim().length < 10) errs.message = m.forms.message;
    if (!form.consent) errs.consent = m.forms.consent;
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById(Object.keys(errs)[0])?.focus(); return; }
    setState("loading");
    const r = await postJson("/api/contact", { ...form, productSlug: product?.slug }, locale);
    if (r.ok) { setState("done"); return; }
    setState("error"); setMsg(r.error ?? m.common.networkError); if (r.fieldErrors) setErrors(r.fieldErrors);
  }

  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={<><span className="metal">{t.titleA}</span> <span className="accent">{t.titleB}</span></>} crumbs={[{ label: t.eyebrow }]} lead={t.lead} />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container checkout">
          <div className="form-section" style={{ position: "relative" }}>
            {state === "done" ? (
              <div className="stack" style={{ textAlign: "center", padding: "32px 0" }} role="status">
                <div className="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></div>
                <h2 className="h3">{t.doneTitle}</h2>
                <p className="muted">{fmt(t.doneText, { email: form.email })}</p>
                <div><Link href="/" className="btn btn--ghost">{t.backHome}</Link></div>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="form-grid">
                <Honeypot value={form.website} onChange={(v) => set("website", v)} />
                <Field id="topic" label={t.topic} className="span-2">
                  <select id="topic" className="select" value={form.topic} onChange={(e) => set("topic", e.target.value as ContactTopic)}>
                    {contactTopics.map((k) => <option key={k} value={k}>{t.topics[k]}</option>)}
                  </select>
                </Field>
                {product && <div className="notice span-2"><Icon name="box" /><span>{t.product} <strong>{product.name}</strong></span></div>}
                <Field id="name" label={t.name} required error={errors.name}>
                  <input id="name" className="input" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} aria-describedby={describedBy("name", errors.name)} />
                </Field>
                <Field id="company" label={t.company}>
                  <input id="company" className="input" autoComplete="organization" value={form.company} onChange={(e) => set("company", e.target.value)} />
                </Field>
                <Field id="email" label={t.email} required error={errors.email}>
                  <input id="email" type="email" className="input" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} aria-describedby={describedBy("email", errors.email)} />
                </Field>
                <Field id="phone" label={t.phone} error={errors.phone}>
                  <input id="phone" type="tel" className="input" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} />
                </Field>
                <Field id="message" label={t.message} required error={errors.message} className="span-2">
                  <textarea id="message" className="textarea" rows={6} value={form.message} onChange={(e) => set("message", e.target.value)} aria-invalid={!!errors.message} aria-describedby={describedBy("message", errors.message)} />
                </Field>
                <div className="span-2 field">
                  <label className="check" htmlFor="consent">
                    <input id="consent" type="checkbox" checked={form.consent} onChange={(e) => set("consent", e.target.checked)} aria-invalid={!!errors.consent} />
                    <span><Link href="/yasal/kvkk-aydinlatma-metni" target="_blank">{t.consentA}</Link>{t.consentB}</span>
                  </label>
                  {errors.consent && <span className="error" role="alert">{errors.consent}</span>}
                </div>
                {state === "error" && <div className="notice notice--red span-2" role="alert"><Icon name="alert" /><span>{msg}</span></div>}
                <div className="span-2">
                  <button type="submit" className="btn btn--primary btn--lg" disabled={state === "loading"}>
                    {state === "loading" ? <><span className="spinner" /> {m.common.sending}</> : <>{t.submit} <Icon name="arrowRight" /></>}
                  </button>
                </div>
              </form>
            )}
          </div>
          <aside className="summary stack">
            <div className="card card--pad stack">
              <span className="eyebrow">{t.directEyebrow}</span>
              <a href={`mailto:${siteConfig.email}`} className="row" style={{ gap: 12, fontSize: "1.05rem", color: "var(--text-strong)" }}><span className="icon-badge"><Icon name="mail" /></span>{siteConfig.email}</a>
              {siteConfig.phone && <p>{siteConfig.phone}</p>}
              {siteConfig.address && <p className="muted">{siteConfig.address}</p>}
              {!siteConfig.phone && <p className="muted" style={{ fontSize: ".85rem" }}>{t.phonePending}</p>}
            </div>
            <div className="card card--pad stack">
              <span className="eyebrow">{t.projectEyebrow}</span>
              <p className="muted">{t.projectText}</p>
              <Link href="/proje-olustur" className="btn btn--ghost">{t.projectCta} <Icon name="arrowRight" /></Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
