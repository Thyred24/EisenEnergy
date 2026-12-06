"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useI18n } from "@/i18n/client";
import { Icon } from "@/components/Icon";
import { Field, Honeypot } from "@/components/Field";
import { postJson } from "@/lib/client/api";
import { engineText } from "@/lib/sizing/text";
import { maskEmail } from "@/lib/format";
import type { CustomerReport, ProjectInput } from "@/lib/sizing/types";
import type { SubmitProjectResponse } from "@/lib/services/projects";

const DRAFT_KEY = "ee_builder_draft_v1";
const SUBMISSION_KEY = "ee_builder_submission_v1";

/** Tarayıcı oturumu başına tek gönderim kimliği: çift tıklama / yeniden deneme mükerrer talep oluşturmaz */
function submissionId(): string {
  try {
    const ex = sessionStorage.getItem(SUBMISSION_KEY);
    if (ex) return ex;
    const id = globalThis.crypto.randomUUID();
    sessionStorage.setItem(SUBMISSION_KEY, id);
    return id;
  } catch {
    return globalThis.crypto.randomUUID();
  }
}

type Verification = SubmitProjectResponse["verification"];
type Phase = "form" | "verify" | "done";

/* ── Sonuç ve teklif talebi ─────────────────────────────── */
export function ResultView({ report: r, input, interpretMode, onEdit, onReset }: { report: CustomerReport; input: ProjectInput; interpretMode?: "ai" | "rules"; onEdit: () => void; onReset: () => void }) {
  const { m, fmt, locale } = useI18n();
  const b = m.builder;
  const E = engineText[locale];
  const [showForm, setShowForm] = useState(false);
  const [contact, setContact] = useState({ name: "", company: "", email: "", phone: "", city: "", message: "", consent: false });
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [phase, setPhase] = useState<Phase>("form");
  const [number, setNumber] = useState("");
  const [verification, setVerification] = useState<Verification | null>(null);
  const [duplicate, setDuplicate] = useState(false);
  const [trackingCode, setTrackingCode] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const level = r.confidence === "yüksek" ? 3 : r.confidence === "orta" ? 2 : 1;
  const confidence = E.confidence[r.confidence];

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (contact.name.trim().length < 2) errs.name = m.forms.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.email.trim())) errs.email = m.forms.email;
    if (contact.phone && !/^[+()\d\s-]{7,20}$/.test(contact.phone.trim())) errs.phone = m.forms.phoneInvalid;
    if (!contact.consent) errs.consent = m.forms.consent;
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById(`q-${Object.keys(errs)[0]}`)?.focus(); return; }
    setState("loading");
    const res = await postJson<SubmitProjectResponse>("/api/projects/submit", { input, contact, interpretMode: interpretMode ?? "manual", website, submissionId: submissionId() }, locale);
    if (res.ok && res.data) {
      const d = res.data;
      setNumber(d.number); setVerification(d.verification); setDuplicate(!!d.duplicate); setState("idle");
      try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* yok say */ }
      if (d.trackingCode) { setTrackingCode(d.trackingCode); setPhase("done"); clearSubmission(); }
      else setPhase("verify");
      return;
    }
    setState("error"); setMsg(res.error ?? m.common.networkError); if (res.fieldErrors) setErrors(res.fieldErrors);
  }

  const clearSubmission = () => { try { sessionStorage.removeItem(SUBMISSION_KEY); } catch { /* yok say */ } };
  const resetAll = () => { clearSubmission(); onReset(); };

  if (phase === "verify" && verification) {
    return (
      <VerifyEmail
        number={number}
        email={contact.email}
        initial={verification}
        duplicate={duplicate}
        onVerified={(code) => { setTrackingCode(code); setPhase("done"); clearSubmission(); }}
        onReset={resetAll}
      />
    );
  }

  if (phase === "done") {
    const verified = verification?.status === "pending" || verification?.status === "verified";
    return <DoneView number={number} email={contact.email} trackingCode={trackingCode} verified={verified} onReset={resetAll} />;
  }

  return (
    <div className="stack-lg">
      <div className="row row--between" style={{ alignItems: "flex-start" }}>
        <div className="stack-sm">
          <span className="badge badge--green"><span className="dot dot--pulse" /> {b.resultBadge}</span>
          <h2 className="h2" tabIndex={-1} style={{ outline: "none" }}>{r.useCaseLabel}</h2>
        </div>
        <div className="stack-sm" style={{ textAlign: "right" }}>
          <span className="mono" style={{ fontSize: ".7rem", letterSpacing: ".14em", color: "var(--text-mute)" }}>{b.infoLevel}</span>
          <span className="confidence" aria-label={fmt(b.infoLevelAria, { v: confidence })}>{[1, 2, 3].map((n) => <i key={n} className={n <= level ? "on" : ""} />)}<span style={{ marginLeft: 8, fontSize: ".85rem", textTransform: "capitalize" }}>{confidence}</span></span>
        </div>
      </div>

      <div className="notice notice--amber"><Icon name="info" /><span>{r.disclaimer}</span></div>

      <div className="result-hero">
        <div className="result-tile"><small>{b.tech}</small><b>{r.recommended.technology}</b><p>{b.sysVoltage} <strong>{r.recommended.voltage}</strong></p></div>
        <div className="result-tile"><small>{b.usable}</small><b>{r.recommended.usableEnergy}</b><p>{b.usableHint}</p></div>
        <div className="result-tile"><small>{b.nominal}</small><b>{r.recommended.capacityRange}</b><p>{r.recommended.capacityNote}</p></div>
      </div>

      {r.recommended.inverter && (
        <div className="result-inverter">
          <span className="icon-badge"><Icon name="bolt" /></span>
          <div className="stack-sm">
            <div className="row">
              <strong style={{ color: "var(--text-strong)" }}>{b.inverter}{r.recommended.inverter.required ? "" : b.ifNeeded}: {r.recommended.inverter.label}</strong>
              {r.recommended.inverter.basis === "estimated" && <span className="badge badge--amber">{b.invEstimated}</span>}
              {r.recommended.inverter.basis === "missing" && <span className="badge badge--blue">{b.invMissing}</span>}
              {r.recommended.inverter.basis === "user" && <span className="badge badge--green">{b.invUser}</span>}
            </div>
            <p className="muted" style={{ fontSize: ".9rem" }}>{r.recommended.inverter.detail}</p>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: "start" }}>
        <section className="stack">
          <h3 className="eyebrow">{b.summary}</h3>
          <ul className="ul-check">{r.summary.map((s) => <li key={s}><Icon name="chevronRight" /><span>{s}</span></li>)}</ul>
          <p className="muted" style={{ fontSize: ".9rem" }}>{r.recommended.powerNote}</p>
        </section>
        <section className="stack">
          <h3 className="eyebrow">{b.why}</h3>
          <ul className="ul-check">{r.rationale.map((s) => <li key={s}><Icon name="check" /><span>{s}</span></li>)}</ul>
        </section>
      </div>

      <section className="stack">
        <h3 className="eyebrow">{b.equipment}</h3>
        <div className="table-wrap">
          <table className="table table--compact">
            <thead><tr><th>{b.eqCol}</th><th>{b.eqWhy}</th></tr></thead>
            <tbody>{r.recommended.equipment.map((e) => <tr key={e.name}><td style={{ color: "var(--text-strong)", fontWeight: 600, whiteSpace: "nowrap" }}>{e.name}</td><td className="muted">{e.reason}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <section className="card card--pad stack">
          <h3 className="eyebrow">{b.assumptions}</h3>
          <ul className="ul-check">{r.assumptions.map((s) => <li key={s}><Icon name="info" /><span>{s}</span></li>)}</ul>
        </section>
        <section className="card card--pad stack">
          <h3 className="eyebrow">{b.toVerify}</h3>
          <ul className="ul-check">{r.toVerify.map((s) => <li key={s}><Icon name="alert" style={{ color: "var(--amber)" }} /><span>{s}</span></li>)}</ul>
        </section>
      </div>

      {r.assumptionSources?.length > 0 && (
        <section className="stack">
          <h3 className="eyebrow">{b.sources2}</h3>
          <div className="table-wrap">
            <table className="table table--compact">
              <thead><tr><th>{b.srcValue}</th><th>{b.srcUsed}</th><th>{b.srcStatus}</th><th>{b.srcSource}</th></tr></thead>
              <tbody>{r.assumptionSources.map((a) => (
                <tr key={a.label}>
                  <td style={{ color: "var(--text-strong)" }}>{a.label}</td>
                  <td className="mono" style={{ whiteSpace: "nowrap" }}>{a.value}</td>
                  <td className="src-status"><span className={`badge ${a.status === "kaynaklı" ? "badge--green" : a.status === "türetilmiş" ? "badge--blue" : "badge--amber"}`}>{E.status[a.status]}</span></td>
                  <td className="muted" style={{ fontSize: ".84rem" }}>{a.source}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      <div className="row no-print">
        <button type="button" className="btn btn--quiet btn--sm" onClick={onEdit}><Icon name="arrowLeft" /> {b.editInfo}</button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => window.print()}><Icon name="printer" /> {b.print}</button>
      </div>

      <div className="cta-band no-print" style={{ gridTemplateColumns: "1fr" }}>
        {!showForm ? (
          <div className="row row--between">
            <div className="stack-sm">
              <h3 className="h3">{b.ctaTitle}</h3>
              <p className="muted">{b.ctaText}</p>
            </div>
            <button type="button" className="btn btn--primary btn--lg" onClick={() => { setShowForm(true); setTimeout(() => formRef.current?.querySelector("input")?.focus(), 50); }}>{b.requestQuote} <Icon name="arrowRight" /></button>
          </div>
        ) : (
          <form ref={formRef} onSubmit={submit} noValidate className="form-grid" style={{ position: "relative" }}>
            <Honeypot value={website} onChange={setWebsite} />
            <div className="span-2 stack-sm"><h3 className="h3">{b.formTitle}</h3><p className="muted" style={{ fontSize: ".9rem" }}>{b.formLead}</p></div>
            <Field id="q-name" label={b.name} required error={errors.name}><input id="q-name" className="input" autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} aria-invalid={!!errors.name} /></Field>
            <Field id="q-company" label={b.company}><input id="q-company" className="input" autoComplete="organization" value={contact.company} onChange={(e) => setContact({ ...contact, company: e.target.value })} /></Field>
            <Field id="q-email" label={b.email} required error={errors.email}><input id="q-email" type="email" className="input" autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} aria-invalid={!!errors.email} /></Field>
            <Field id="q-phone" label={b.phone} error={errors.phone}><input id="q-phone" type="tel" className="input" autoComplete="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} aria-invalid={!!errors.phone} /></Field>
            <Field id="q-city" label={b.city}><input id="q-city" className="input" value={contact.city} onChange={(e) => setContact({ ...contact, city: e.target.value })} /></Field>
            <Field id="q-message" label={b.message} className="span-2"><textarea id="q-message" className="textarea" rows={3} value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} /></Field>
            <div className="span-2 field">
              <label className="check" htmlFor="q-consent"><input id="q-consent" type="checkbox" checked={contact.consent} onChange={(e) => setContact({ ...contact, consent: e.target.checked })} aria-invalid={!!errors.consent} /><span><Link href="/yasal/kvkk-aydinlatma-metni" target="_blank">{b.consentA}</Link>{b.consentB}</span></label>
              {errors.consent && <span className="error" role="alert">{errors.consent}</span>}
            </div>
            {state === "error" && <div className="notice notice--red span-2" role="alert"><Icon name="alert" /><span>{msg}</span></div>}
            <div className="span-2 row">
              <button type="submit" className="btn btn--primary btn--lg" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> {b.sending}</> : <>{b.send} <Icon name="arrowRight" /></>}</button>
              <button type="button" className="btn btn--quiet" onClick={() => setShowForm(false)}>{b.cancel}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ── E-posta doğrulama ─────────────────────────────────── */

/**
 * Kod girişi. Arayüz e-posta gönderilmiş gibi DAVRANMAZ: durum sunucudan gelir
 * (pending = gerçekten gönderildi veya test posta kutusuna yazıldı; send_failed /
 * not_configured = gönderilmedi) ve buna göre farklı mesaj gösterilir.
 */
function VerifyEmail({ number, email, initial, duplicate, onVerified, onReset }: {
  number: string; email: string; initial: Verification; duplicate: boolean;
  onVerified: (trackingCode: string) => void; onReset: () => void;
}) {
  const { m, fmt, locale } = useI18n();
  const b = m.builder;
  const [v, setV] = useState<Verification>(initial);
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "verifying" | "resending">("idle");
  const [error, setError] = useState(initial.message && initial.status !== "pending" ? initial.message : "");
  const [info, setInfo] = useState("");
  const [wait, setWait] = useState(initial.status === "pending" ? initial.resendAfter : 0);
  const inputRef = useRef<HTMLInputElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { headRef.current?.focus(); }, []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);

  const canEnter = v.status === "pending" && !!v.id;
  const alreadyVerified = v.status === "verified";

  async function verify(e: FormEvent) {
    e.preventDefault();
    const c = code.replace(/\D/g, "");
    if (c.length !== 6) { setError(b.vCodeInvalid); inputRef.current?.focus(); return; }
    setState("verifying"); setError(""); setInfo("");
    const r = await postJson<{ number: string; trackingCode: string }>("/api/projects/verify", { verificationId: v.id, code: c }, locale);
    setState("idle");
    if (r.ok && r.data) { onVerified(r.data.trackingCode); return; }
    setError(r.error ?? m.common.networkError);
    setCode("");
    inputRef.current?.focus();
  }

  async function resend() {
    if (!v.id) return;
    setState("resending"); setError(""); setInfo("");
    const r = await postJson<Verification & { retryAfter?: number }>("/api/projects/resend", { verificationId: v.id }, locale);
    setState("idle");
    if (r.ok && r.data) { setV(r.data); setWait(r.data.resendAfter); setInfo(b.vResent); setCode(""); inputRef.current?.focus(); return; }
    setError(r.error ?? m.common.networkError);
    const s = r.error?.match(/(\d+)\s*(saniye|seconds|Sekunden)/);
    if (s) setWait(Number(s[1]));
  }

  return (
    <div className="stack-lg verify-panel">
      <div className="stack-sm">
        <span className="badge badge--green"><Icon name="mail" width={14} height={14} /> {fmt(b.vSaved, { number })}</span>
        <h2 className="h2" ref={headRef} tabIndex={-1} style={{ outline: "none" }}>
          {canEnter || alreadyVerified ? b.vTitle : v.status === "not_configured" ? b.vNotConfiguredTitle : b.vFailedTitle}
        </h2>
        {duplicate && <p className="muted">{b.vDuplicate}</p>}
      </div>

      {alreadyVerified && <div className="notice"><Icon name="check" /><span>{b.vAlreadyVerified}</span></div>}

      {v.status === "not_configured" && (
        <div className="notice notice--amber" role="status"><Icon name="info" /><span>{b.vNotConfigured}</span></div>
      )}

      {v.status === "send_failed" && error && (
        <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{error}</span></div>
      )}

      {canEnter && (
        <>
          <p className="lead" style={{ fontSize: "1.02rem" }}>{fmt(b.vSent, { email: maskEmail(email), min: v.ttlMinutes })}</p>
          {v.delivery === "test" && <div className="notice notice--amber" role="note"><Icon name="info" /><span>{b.vTest}</span></div>}
          <form className="verify-form" onSubmit={verify} noValidate>
            <Field id="v-code" label={b.vCode} hint={b.vCodeHint} error={v.status === "pending" ? error || undefined : undefined}>
              <input
                ref={inputRef}
                id="v-code"
                className="input mono verify-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                value={code}
                onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
                aria-invalid={!!error || undefined}
                autoFocus
              />
            </Field>
            <div className="row">
              <button type="submit" className="btn btn--primary btn--lg" disabled={state !== "idle" || code.length !== 6}>
                {state === "verifying" ? <><span className="spinner" /> {b.vVerifying}</> : <><Icon name="check" /> {b.vVerify}</>}
              </button>
              <button type="button" className="btn btn--ghost" onClick={resend} disabled={state !== "idle" || wait > 0}>
                {state === "resending" ? <><span className="spinner" /> {b.vResending}</> : wait > 0 ? fmt(b.vResendIn, { s: wait }) : b.vResend}
              </button>
            </div>
          </form>
          {info && <div className="notice" role="status"><Icon name="check" /><span>{info}</span></div>}
        </>
      )}

      {v.status === "send_failed" && v.id && (
        <div className="row">
          <button type="button" className="btn btn--primary" onClick={resend} disabled={state !== "idle" || wait > 0}>
            {state === "resending" ? <><span className="spinner" /> {b.vResending}</> : wait > 0 ? fmt(b.vResendIn, { s: wait }) : b.vResend}
          </button>
        </div>
      )}
      {v.status === "send_failed" && !error && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{b.vSendFailed}</span></div>}

      <div className="stack-sm muted" style={{ fontSize: ".86rem" }}>
        <p><Icon name="shield" width={14} height={14} style={{ display: "inline", verticalAlign: "-2px" }} /> {b.vWhy}</p>
        {canEnter && <p>{b.vNoMail}</p>}
        <p>{b.vWrongEmail} <Link href="/iletisim" className="accent">{m.nav.contact}</Link></p>
      </div>

      <div className="row">
        <Link href="/urunler" className="btn btn--quiet">{b.browse}</Link>
        <button type="button" className="btn btn--quiet" onClick={onReset}>{b.newProject2}</button>
      </div>
    </div>
  );
}

/* ── Tamamlandı ────────────────────────────────────────── */
function DoneView({ number, email, trackingCode, verified, onReset }: { number: string; email: string; trackingCode: string; verified: boolean; onReset: () => void }) {
  const { m, fmt } = useI18n();
  const b = m.builder;
  const [copied, setCopied] = useState(false);
  const link = <Link href="/proje-takip" className="accent">{b.trackPage}</Link>;
  const [hintA, hintB] = b.trackingHint.split("{link}");
  return (
    <div className="stack-lg" style={{ textAlign: "center", padding: "24px 0" }} role="status">
      <div className="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></div>
      <div className="stack">
        <h2 className="h2">{b.doneTitle}</h2>
        <p className="lead" style={{ margin: "0 auto" }}>{verified ? fmt(b.doneVerified, { email: maskEmail(email) }) : b.doneUnverified}</p>
      </div>
      <div className="grid-2" style={{ textAlign: "left", maxWidth: 760, margin: "0 auto", width: "100%" }}>
        {trackingCode && (
          <div className="card card--pad stack-sm">
            <span className="eyebrow">{b.trackingNo}</span>
            <div className="row" style={{ flexWrap: "nowrap", justifyContent: "space-between" }}>
              <strong className="mono" style={{ fontSize: "1.02rem", color: "var(--text-strong)", wordBreak: "break-all" }}>{trackingCode}</strong>
              <button type="button" className="icon-btn" aria-label={b.copyTracking} onClick={() => { navigator.clipboard?.writeText(trackingCode).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => undefined); }}><Icon name={copied ? "check" : "doc"} /></button>
            </div>
            <p className="muted" style={{ fontSize: ".84rem" }}>{hintA}{link}{hintB}</p>
          </div>
        )}
        <div className="card card--pad stack-sm">
          <span className="eyebrow">{b.projectNo}</span>
          <strong className="mono" style={{ display: "block", fontSize: "1.02rem", color: "var(--text-strong)", wordBreak: "break-all" }}>{number}</strong>
          <p className="muted" style={{ fontSize: ".84rem" }}>{b.projectNoHint}</p>
        </div>
      </div>
      <div className="row" style={{ justifyContent: "center" }}>
        <Link href="/urunler" className="btn btn--ghost">{b.browse}</Link>
        <button type="button" className="btn btn--primary" onClick={onReset}>{b.newProject2}</button>
      </div>
    </div>
  );
}
