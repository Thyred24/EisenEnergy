"use client";
import { useMemo, useState, type FormEvent } from "react";
import { Link, useI18n, useLocaleRouter } from "@/i18n/client";
import { localeNames } from "@/i18n/config";
import { Icon } from "@/components/Icon";
import { StatusPill } from "./AdminShell";
import { postJson } from "@/lib/client/api";
import { orderStatuses, paymentStatuses, projectStatuses, type AuditEntry, type ContactMessage, type EmailLogEntry, type OrderRecord, type ProjectRecord } from "@/lib/store/types";
import type { CatalogProduct } from "@/lib/services/catalog";
import type { IntegrationStatus } from "@/lib/services/deps";
import { getCategories, stockLabel, type StockStatus } from "@/content/products";
import { engineText } from "@/lib/sizing/text";

/** Müşteriye e-posta giden durumlar (sunucudaki kuralla aynı: lib/services/admin.ts) */
const PROJECT_NOTIFY = ["reviewing", "quote_sent", "accepted", "closed"] as const;
const ORDER_NOTIFY = ["preparing", "shipped", "delivered", "cancelled"] as const;

const STOCKS: StockStatus[] = ["in_stock", "low_stock", "on_order", "out_of_stock"];

/** Panel ortak yardımcıları: durum etiketleri ve biçimlendirme arayüz dilinde */
function useAdmin() {
  const i = useI18n();
  const st = i.m.status;
  return {
    ...i,
    a: i.m.admin,
    pLabel: (v: ProjectRecord["status"]) => st.project[v] ?? v,
    oLabel: (v: OrderRecord["status"]) => st.order[v] ?? v,
    payLabel: (v: OrderRecord["paymentStatus"]) => st.payment[v] ?? v,
    formatDate: i.date,
    formatPrice: i.price,
  };
}


function Empty({ icon = "info", title, text }: { icon?: "info" | "cart" | "sparkle" | "message"; title: string; text: string }) {
  return <div className="empty"><span className="icon-badge"><Icon name={icon} /></span><strong>{title}</strong><p>{text}</p></div>;
}

/* ── Giriş ─────────────────────────────────────────────── */
export function LoginView({ devHint }: { devHint?: { email: string; password: string } | null }) {
  const router = useLocaleRouter();
  const { a, locale } = useAdmin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState("loading");
    const r = await postJson("/api/admin/login", { email, password }, locale);
    if (r.ok) { router.push("/yonetim"); router.refresh(); return; }
    setState("error"); setErr(r.error ?? a.loginFailed);
  }
  return (
    <div className="login-wrap">
      <form className="login-card stack" onSubmit={submit}>
        <img src="/brand/eisen-lockup.webp" alt="Eisen Energy" width={900} height={752} style={{ width: 150, margin: "0 auto 6px" }} />
        <div style={{ textAlign: "center" }}><span className="eyebrow" style={{ justifyContent: "center" }}>{a.loginEyebrow}</span><p className="muted" style={{ fontSize: ".88rem", marginTop: 8 }}>{a.loginLead}</p></div>
        <div className="field"><label htmlFor="a-email">{a.email}</label><input id="a-email" type="email" className="input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="field"><label htmlFor="a-pass">{a.password}</label><input id="a-pass" type="password" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{err}</span></div>}
        <button className="btn btn--primary btn--lg btn--block" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> {a.loggingIn}</> : <><Icon name="lock" /> {a.login}</>}</button>
        {devHint && <div className="notice notice--amber" style={{ fontSize: ".8rem" }}><Icon name="info" /><span><strong>{a.devLogin}</strong> {devHint.email} / {devHint.password}<br />{a.devLoginNote}</span></div>}
        <Link href="/" className="btn btn--quiet btn--sm" style={{ justifySelf: "center" }}><Icon name="arrowLeft" /> {a.backToSite}</Link>
      </form>
    </div>
  );
}

/* ── Genel bakış ───────────────────────────────────────── */
export function DashboardView({ projects, orders, messages, integrations }: { projects: ProjectRecord[]; orders: OrderRecord[]; messages: ContactMessage[]; integrations: IntegrationStatus }) {
  const { a, fmt } = useAdmin();
  const openProjects = projects.filter((p) => !["closed", "accepted"].includes(p.status)).length;
  const unverified = projects.filter((p) => p.emailVerification && p.emailVerification.status !== "verified").length;
  const newOrders = orders.filter((o) => o.status === "received").length;
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">{a.nav.overview}</span><h1 style={{ marginTop: 8 }}>{a.welcome}</h1></div></div>
      <div className="kpis">
        <div className="kpi"><small>{a.kNewProjects}</small><b>{projects.filter((p) => p.status === "new").length}</b><span>{fmt(a.kOpen, { n: openProjects })}</span></div>
        <div className="kpi"><small>{a.kNewOrders}</small><b>{newOrders}</b><span>{fmt(a.kTotal, { n: orders.length })}</span></div>
        <div className="kpi"><small>{a.kUnread}</small><b>{messages.filter((m) => !m.handled).length}</b><span>{fmt(a.kTotal, { n: messages.length })}</span></div>
        <div className="kpi"><small>{a.kUnverified}</small><b>{unverified}</b><span>{a.kUnverifiedHint}</span></div>
        <div className="kpi"><small>{a.kPayment}</small><b style={{ fontSize: "1.2rem", marginTop: 14 }}>{integrations.payment === "test" ? a.payTest : integrations.payment === "live" ? a.payLive : a.payOff}</b><span>{integrations.paymentLabel}</span></div>
      </div>
      <div className="admin-grid" style={{ marginTop: 18 }}>
        <div>
          <section className="panel">
            <h2>{a.recentProjects} <Link href="/yonetim/projeler" className="link-arrow" style={{ fontSize: ".85rem" }}>{a.all} <Icon name="arrowRight" /></Link></h2>
            {projects.length ? <ProjectTable list={projects.slice(0, 5)} /> : <Empty icon="sparkle" title={a.noProjects} text={a.noProjectsText} />}
          </section>
          <section className="panel">
            <h2>{a.recentOrders} <Link href="/yonetim/siparisler" className="link-arrow" style={{ fontSize: ".85rem" }}>{a.all} <Icon name="arrowRight" /></Link></h2>
            {orders.length ? <OrderTable list={orders.slice(0, 5)} /> : <Empty icon="cart" title={a.noOrders} text={a.noOrdersText} />}
          </section>
        </div>
        <IntegrationPanel s={integrations} />
      </div>
    </>
  );
}

export function IntegrationPanel({ s }: { s: IntegrationStatus }) {
  const { a } = useAdmin();
  const Row = ({ label, ok, text, warn }: { label: string; ok: boolean; text: string; warn?: boolean }) => (
    <div className="integration"><span>{label}</span><span className={`badge ${ok ? "badge--green" : warn ? "badge--amber" : "badge--red"}`}><span className="dot" />{text}</span></div>
  );
  return (
    <section className="panel">
      <h2>{a.integrations}</h2>
      <Row label={a.iEmail} ok={s.email === "smtp" || s.email === "resend"} warn text={s.email === "smtp" ? a.iEmailSmtp : s.email === "resend" ? a.iEmailResend : s.email === "test" ? a.iEmailTest : a.iEmailOff} />
      <Row label={a.iVerify} ok={s.verification && s.email !== "off"} warn text={s.email === "off" ? a.iVerifyNoMail : s.verification ? a.iVerifyOn : a.iVerifyNoSecret} />
      <Row label={a.iPayment} ok={s.payment === "live"} warn={s.payment === "test"} text={s.payment === "live" ? a.iLive : s.payment === "test" ? a.iTestMode : a.iMissing} />
      <Row label={a.iPromo} ok={s.promotions} warn text={s.promotions ? a.iPromoOn : a.iPromoOff} />
      <Row label={a.iAi} ok={s.ai} warn text={s.ai ? a.iAiOn : a.iAiOff} />
      <Row label={a.iStore} ok={s.storage === "redis"} warn={s.storage !== "unavailable"} text={s.storage === "redis" ? a.iStoreRedis : s.storage === "file" ? a.iStoreFile : s.storage === "memory" ? a.iStoreMemory : a.iStoreOff} />
      <Row label={a.iAdmins} ok={s.adminUsers} warn text={s.adminUsers ? a.iDefined : a.iDevAccount} />
      <Row label={a.iSession} ok={s.sessionSecret} warn text={s.sessionSecret ? a.iDefined : a.iDevKey} />
      <p className="muted" style={{ fontSize: ".8rem", marginTop: 12 }}>{a.iEnvNote}</p>
    </section>
  );
}

/* ── Proje talepleri ───────────────────────────────────── */
function VerifyBadge({ p }: { p: ProjectRecord }) {
  const { m } = useAdmin();
  const v = p.emailVerification;
  const label = v ? m.status.emailVerification[v.status] : m.status.emailVerification.legacy;
  const cls = !v ? "" : v.status === "verified" ? "badge--green" : v.status === "pending" ? "badge--amber" : "badge--red";
  return <span className={`badge ${cls}`} style={{ height: "auto", whiteSpace: "normal", fontSize: ".7rem" }}>{label}</span>;
}

function ProjectTable({ list }: { list: ProjectRecord[] }) {
  const { a, pLabel, formatDate, locale } = useAdmin();
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>{a.colProject}</th><th>{a.colCustomer}</th><th>{a.colUse}</th><th>{a.colCapacity}</th><th>{a.colEmail}</th><th>{a.colStatus}</th><th>{a.colDate}</th></tr></thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id} className="row-link">
              <td><Link href={`/yonetim/projeler/${p.id}`} className="mono">{p.number}</Link></td>
              <td>{p.contact.name}<div className="muted" style={{ fontSize: ".8rem" }}>{p.contact.company || p.contact.email}</div></td>
              <td>{p.input.useCase ? engineText[locale].useCase[p.input.useCase] : p.customerReport.useCaseLabel}</td>
              <td className="mono" style={{ fontSize: ".85rem" }}>{p.customerReport.recommended.capacityRange}</td>
              <td><VerifyBadge p={p} /></td>
              <td><StatusPill value={p.status} label={pLabel(p.status)} /></td>
              <td className="muted" style={{ whiteSpace: "nowrap" }}>{formatDate(p.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ProjectsView({ projects }: { projects: ProjectRecord[] }) {
  const { a, fmt, pLabel } = useAdmin();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const list = useMemo(() => {
    const t = q.trim().toLocaleLowerCase("tr-TR");
    return projects.filter((p) => (status === "all" || p.status === status) && (!t || [p.number, p.contact.name, p.contact.email, p.contact.company ?? "", p.customerReport.useCaseLabel, p.input.description].join(" ").toLocaleLowerCase("tr-TR").includes(t)));
  }, [projects, q, status]);
  return (
    <>
      <div className="admin-top">
        <div><span className="eyebrow">{a.projectsEyebrow}</span><h1 style={{ marginTop: 8 }}>{a.nav.projects}</h1></div>
        <a href="/api/admin/export?type=projects" className="btn btn--ghost btn--sm"><Icon name="download" /> {a.exportCsv}</a>
      </div>
      <div className="toolbar">
        <div className="search"><Icon name="search" /><input className="input" type="search" placeholder={a.searchProjects} value={q} onChange={(e) => setQ(e.target.value)} aria-label={a.searchProjectsAria} /></div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={a.filterStatus}>
          <option value="all">{a.allStatuses}</option>
          {projectStatuses.map((s) => <option key={s.value} value={s.value}>{pLabel(s.value)} ({projects.filter((p) => p.status === s.value).length})</option>)}
        </select>
        <span className="muted" style={{ fontSize: ".85rem" }}>{fmt(a.records, { n: list.length })}</span>
      </div>
      {list.length ? <ProjectTable list={list} /> : <Empty icon="sparkle" title={projects.length ? a.noMatchProjects : a.noProjects} text={projects.length ? a.changeFilter : a.noProjectsYet} />}
    </>
  );
}

interface SaveResponse { ok: boolean; statusChanged?: boolean; emailSkipped?: "unverified" | "not_notified"; notifyList?: string; email?: { status: "sent" | "not_configured" | "failed" | "test"; error?: string; to: string } | null }

/** Kaydetme sonrası durum: kayıt her zaman saklanır; e-posta sonucu ayrıca ve açıkça gösterilir */
function SaveFeedback({ res, notifyList }: { res: SaveResponse | null; notifyList: string }) {
  const { a, fmt } = useAdmin();
  if (!res) return null;
  if (!res.statusChanged) return <div className="notice notice--plain" role="status"><Icon name="check" /><span>{a.fbNoChange}</span></div>;
  if (res.emailSkipped === "not_notified") return <div className="notice notice--plain" role="status"><Icon name="check" /><span>{fmt(a.fbNotNotified, { list: notifyList })}</span></div>;
  if (res.emailSkipped === "unverified") return <div className="notice notice--amber" role="status"><Icon name="info" /><span>{a.fbUnverified}</span></div>;
  const e = res.email;
  if (!e) return null;
  if (e.status === "sent") return <div className="notice" role="status"><Icon name="mail" /><span>{fmt(a.fbSent, { to: e.to })}</span></div>;
  if (e.status === "test") return <div className="notice notice--amber" role="status"><Icon name="info" /><span>{a.fbTest}</span></div>;
  if (e.status === "not_configured") return <div className="notice notice--amber" role="alert"><Icon name="alert" /><span>{a.fbNotConfigured}</span></div>;
  return <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{fmt(a.fbFailed, { err: e.error ? ` (${e.error})` : "" })}</span></div>;
}

export function ProjectDetailView({ project: p, actor }: { project: ProjectRecord; actor: string }) {
  const router = useLocaleRouter();
  const { a, m, fmt, locale, pLabel, formatDate } = useAdmin();
  const [tab, setTab] = useState<"company" | "customer" | "input">("company");
  const [status, setStatus] = useState(p.status);
  const [assignee, setAssignee] = useState(p.assignee ?? "");
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [err, setErr] = useState("");
  const [feedback, setFeedback] = useState<SaveResponse | null>(null);
  const c = p.companyReport;
  const r = p.customerReport;

  async function save(e: FormEvent) {
    e.preventDefault();
    setState("saving"); setFeedback(null);
    const res = await postJson<SaveResponse>(`/api/admin/projects/${p.id}`, { status, assignee, note }, locale, "PATCH");
    if (res.ok) { setNote(""); setState("saved"); setFeedback(res.data ?? null); router.refresh(); setTimeout(() => setState("idle"), 2000); }
    else { setState("error"); setErr(res.error ?? ""); }
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <Link href="/yonetim/projeler" className="btn btn--quiet btn--sm" style={{ paddingLeft: 0 }}><Icon name="arrowLeft" /> {a.nav.projects}</Link>
          <h1 className="mono" style={{ marginTop: 6 }}>{p.number}</h1>
          <div className="row" style={{ marginTop: 8 }}><StatusPill value={p.status} label={pLabel(p.status)} /><span className="muted" style={{ fontSize: ".85rem" }}>{formatDate(p.createdAt, true)} · {a.interpret}: {p.interpretMode === "ai" ? a.iAiShort : p.interpretMode === "rules" ? a.iRulesShort : a.iManual}</span><VerifyBadge p={p} /></div>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => {
          const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
          const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${p.number}.json`; a.click(); URL.revokeObjectURL(a.href);
        }}><Icon name="download" /> {a.downloadJson}</button>
      </div>
      <div className="admin-grid">
        <div>
          <section className="panel">
            <div className="tabs" role="tablist">
              <button role="tab" aria-selected={tab === "company"} onClick={() => setTab("company")}>{a.tabCompany}</button>
              <button role="tab" aria-selected={tab === "customer"} onClick={() => setTab("customer")}>{a.tabCustomer}</button>
              <button role="tab" aria-selected={tab === "input"} onClick={() => setTab("input")}>{a.tabInput}</button>
            </div>
            {tab === "company" && (
              <div className="stack">
                <div className="internal-banner"><Icon name="lock" /> {fmt(a.internalBanner, { status: c.reviewStatus })}</div>
                {locale !== "tr" && <p className="muted" style={{ fontSize: ".8rem" }}>{a.dataLangNote}</p>}
                {c.riskFlags.length > 0 && <div className="notice notice--amber"><Icon name="alert" /><div>{c.riskFlags.map((f) => <div key={f}>{f}</div>)}</div></div>}
                <h3 className="eyebrow">{a.packDraft}</h3>
                <dl className="kv-list">{c.packDraft.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>
                <h3 className="eyebrow" style={{ marginTop: 10 }}>{a.components}</h3>
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>{a.cComp}</th><th>{a.cQty}</th><th>{a.cReq}</th><th>{a.cStatus}</th></tr></thead>
                  <tbody>{c.components.map((x) => <tr key={x.item}><td style={{ fontWeight: 600, color: "var(--text-strong)" }}>{x.item}</td><td className="mono">{x.qty}</td><td>{x.requirement}</td><td><span className={`badge ${x.status === "veri yok" ? "badge--red" : x.status === "doğrulanmalı" ? "badge--amber" : ""}`}>{x.status}</span></td></tr>)}</tbody>
                </table></div>
                <h3 className="eyebrow" style={{ marginTop: 10 }}>{a.calcs}</h3>
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>{a.calcQty}</th><th>{a.calcVal}</th><th>{a.calcFormula}</th></tr></thead>
                  <tbody>{c.calculations.map((x) => <tr key={x.label}><td>{x.label}</td><td className="mono">{x.value}</td><td className="mono muted" style={{ fontSize: ".8rem" }}>{x.formula ?? ""}</td></tr>)}</tbody>
                </table></div>
                <div className="grid-2" style={{ gap: 14 }}>
                  <div><h3 className="eyebrow">{a.assumptions}</h3><ul className="ul-check" style={{ marginTop: 10 }}>{c.assumptions.map((x) => <li key={x}><Icon name="info" /><span>{x}</span></li>)}</ul></div>
                  <div><h3 className="eyebrow">{a.limits}</h3><ul className="ul-check" style={{ marginTop: 10 }}>{c.limits.map((x) => <li key={x}><Icon name="alert" /><span>{x}</span></li>)}</ul></div>
                  <div><h3 className="eyebrow">{a.missing}</h3><ul className="ul-check" style={{ marginTop: 10 }}>{(c.missing.length ? c.missing : [a.noMissing]).map((x) => <li key={x}><Icon name="chevronRight" /><span>{x}</span></li>)}</ul></div>
                  <div><h3 className="eyebrow">{a.compat}</h3><ul className="ul-check" style={{ marginTop: 10 }}>{c.compatibility.map((x) => <li key={x}><Icon name="chevronRight" /><span>{x}</span></li>)}</ul></div>
                </div>
                <dl className="kv-list"><div><dt>{a.cost}</dt><dd>{c.costNote}</dd></div><div><dt>{a.supply}</dt><dd>{c.supplyNote}</dd></div></dl>
              </div>
            )}
            {tab === "customer" && (
              <div className="stack">
                <div className="notice notice--plain"><Icon name="info" /><span>{fmt(a.customerSummary, { v: engineText[locale].confidence[r.confidence], lang: localeNames[p.locale ?? "tr"] })}</span></div>
                <dl className="kv-list">
                  <div><dt>{a.tech}</dt><dd>{r.recommended.technology}</dd></div>
                  <div><dt>{a.voltage}</dt><dd>{r.recommended.voltage}</dd></div>
                  {r.recommended.usableEnergy && <div><dt>{a.usable}</dt><dd>{r.recommended.usableEnergy}</dd></div>}
                  <div><dt>{a.nominal}</dt><dd>{r.recommended.capacityRange} — {r.recommended.capacityNote}</dd></div>
                  {r.recommended.inverter && <div><dt>{a.inverter}</dt><dd>{r.recommended.inverter.label} — {r.recommended.inverter.detail}</dd></div>}
                  <div><dt>{a.power}</dt><dd>{r.recommended.powerNote}</dd></div>
                </dl>
                <h3 className="eyebrow">{a.summary}</h3><ul className="ul-check">{r.summary.map((x) => <li key={x}><Icon name="chevronRight" /><span>{x}</span></li>)}</ul>
                <h3 className="eyebrow">{a.equipment}</h3><ul className="ul-check">{r.recommended.equipment.map((x) => <li key={x.name}><Icon name="check" /><span><strong>{x.name}</strong> — {x.reason}</span></li>)}</ul>
                <h3 className="eyebrow">{a.toVerify}</h3><ul className="ul-check">{r.toVerify.map((x) => <li key={x}><Icon name="alert" /><span>{x}</span></li>)}</ul>
              </div>
            )}
            {tab === "input" && (
              <div className="stack">
                <h3 className="eyebrow">{a.originalText}</h3>
                <blockquote className="note-item" style={{ whiteSpace: "pre-wrap" }}>{p.input.description || "—"}</blockquote>
                <h3 className="eyebrow">{a.structured}</h3>
                <dl className="kv-list">{c.inputsUsed.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>
                {p.input.loads.length > 0 && (
                  <div className="table-wrap"><table className="table">
                    <thead><tr><th>{a.lDevice}</th><th>{a.lPower}</th><th>{a.lQty}</th><th>{a.lHours}</th></tr></thead>
                    <tbody>{p.input.loads.map((l) => <tr key={l.id}><td>{l.name || "—"}</td><td className="mono">{l.watts ?? "—"} W</td><td className="mono">{l.qty}</td><td className="mono">{l.hoursPerDay ?? "—"}</td></tr>)}</tbody>
                  </table></div>
                )}
              </div>
            )}
          </section>
        </div>
        <div>
          <section className="panel">
            <h2>{a.customer}</h2>
            <dl className="kv-list">
              <div><dt>{a.name}</dt><dd>{p.contact.name}</dd></div>
              {p.contact.company && <div><dt>{a.company}</dt><dd>{p.contact.company}</dd></div>}
              <div><dt>{a.email}</dt><dd><a href={`mailto:${p.contact.email}?subject=${encodeURIComponent(p.number)}`} className="accent">{p.contact.email}</a></dd></div>
              <div><dt>{a.emailVerification}</dt><dd><VerifyBadge p={p} />{p.emailVerification?.verifiedAt && <div className="muted" style={{ fontSize: ".8rem" }}>{fmt(a.verifiedAt, { d: formatDate(p.emailVerification.verifiedAt, true) })}</div>}{p.emailVerification?.lastSentAt && p.emailVerification.status !== "verified" && <div className="muted" style={{ fontSize: ".8rem" }}>{fmt(a.lastSent, { d: formatDate(p.emailVerification.lastSentAt, true) })}</div>}</dd></div>
              {p.contact.phone && <div><dt>{a.phone}</dt><dd><a href={`tel:${p.contact.phone}`}>{p.contact.phone}</a></dd></div>}
              {p.contact.city && <div><dt>{a.city}</dt><dd>{p.contact.city}</dd></div>}
              <div><dt>{a.language}</dt><dd>{localeNames[p.locale ?? "tr"]}</dd></div>
              {p.contact.message && <div><dt>{a.message}</dt><dd style={{ whiteSpace: "pre-wrap" }}>{p.contact.message}</dd></div>}
            </dl>
          </section>
          <form className="panel stack" onSubmit={save}>
            <h2>{a.quoteProcess}</h2>
            <div className="field">
              <label htmlFor="p-status">{a.status}</label>
              <select id="p-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as ProjectRecord["status"])} aria-describedby="p-status-public">{projectStatuses.map((s) => <option key={s.value} value={s.value}>{pLabel(s.value)}</option>)}</select>
              <span className="hint" id="p-status-public">{a.projectEmailRule} {a.publicSees} <strong>{m.status.publicStage[status].label}</strong>{status !== p.status && (PROJECT_NOTIFY as readonly string[]).includes(status) ? (p.emailVerification && p.emailVerification.status !== "verified" ? a.willNotEmail : a.willEmail) : ""}{!p.trackingHash ? a.noTracking : ""}</span>
            </div>
            <div className="field"><label htmlFor="p-assignee">{a.assignee}</label><input id="p-assignee" className="input" value={assignee} placeholder={actor} onChange={(e) => setAssignee(e.target.value)} /></div>
            <div className="field"><label htmlFor="p-note">{a.internalNote}</label><textarea id="p-note" className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={a.notePh} /></div>
            {state === "error" && <div className="notice notice--red"><Icon name="alert" /><span>{err}</span></div>}
            <SaveFeedback res={feedback} notifyList={PROJECT_NOTIFY.map((x) => pLabel(x)).join(", ")} />
            <button className="btn btn--primary" disabled={state === "saving"}>{state === "saving" ? <><span className="spinner" /> {a.saving}</> : state === "saved" ? <><Icon name="check" /> {a.saved}</> : a.save}</button>
          </form>
          <section className="panel stack">
            <h2>{a.notes}</h2>
            {p.notes.length ? p.notes.slice().reverse().map((n) => <div key={n.id} className="note-item"><small>{n.author} · {formatDate(n.at, true)}</small>{n.text}</div>) : <p className="muted" style={{ fontSize: ".88rem" }}>{a.noNotes}</p>}
          </section>
          <section className="panel">
            <h2>{a.history}</h2>
            <ol className="timeline">{p.history.slice().reverse().map((h, i) => <li key={i}><time>{formatDate(h.at, true)}</time>{h.action} <span className="muted">· {h.by}</span></li>)}</ol>
          </section>
        </div>
      </div>
    </>
  );
}

/* ── Siparişler ────────────────────────────────────────── */
function OrderTable({ list }: { list: OrderRecord[] }) {
  const { a, oLabel, payLabel, formatDate, formatPrice } = useAdmin();
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>{a.colOrder}</th><th>{a.colCustomer}</th><th>{a.colAmount}</th><th>{a.colPayment}</th><th>{a.colStatus}</th><th>{a.colDate}</th></tr></thead>
        <tbody>
          {list.map((o) => (
            <tr key={o.id} className="row-link">
              <td><Link href={`/yonetim/siparisler/${o.id}`} className="mono">{o.number}</Link>{o.paymentMode === "test" && <div><span className="badge badge--amber" style={{ height: 20, fontSize: ".68rem" }}>TEST</span></div>}</td>
              <td>{o.customer.name}<div className="muted" style={{ fontSize: ".8rem" }}>{o.shippingAddress.city}</div></td>
              <td className="mono">{formatPrice(o.subtotal, o.currency)}</td>
              <td style={{ fontSize: ".82rem" }}>{payLabel(o.paymentStatus)}</td>
              <td><StatusPill value={o.status} label={oLabel(o.status)} /></td>
              <td className="muted" style={{ whiteSpace: "nowrap" }}>{formatDate(o.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function OrdersView({ orders }: { orders: OrderRecord[] }) {
  const { a, fmt, oLabel } = useAdmin();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const list = useMemo(() => {
    const t = q.trim().toLocaleLowerCase("tr-TR");
    return orders.filter((o) => (status === "all" || o.status === status) && (!t || [o.number, o.customer.name, o.customer.email, o.customer.phone, o.shippingAddress.city].join(" ").toLocaleLowerCase("tr-TR").includes(t)));
  }, [orders, q, status]);
  return (
    <>
      <div className="admin-top">
        <div><span className="eyebrow">{a.ordersEyebrow}</span><h1 style={{ marginTop: 8 }}>{a.nav.orders}</h1></div>
        <a href="/api/admin/export?type=orders" className="btn btn--ghost btn--sm"><Icon name="download" /> {a.exportCsv}</a>
      </div>
      <div className="toolbar">
        <div className="search"><Icon name="search" /><input className="input" type="search" placeholder={a.searchOrders} value={q} onChange={(e) => setQ(e.target.value)} aria-label={a.searchOrdersAria} /></div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={a.filterStatus}>
          <option value="all">{a.allStatuses}</option>
          {orderStatuses.map((s) => <option key={s.value} value={s.value}>{oLabel(s.value)}</option>)}
        </select>
        <span className="muted" style={{ fontSize: ".85rem" }}>{fmt(a.records, { n: list.length })}</span>
      </div>
      {list.length ? <OrderTable list={list} /> : <Empty icon="cart" title={orders.length ? a.noMatchOrders : a.noOrders} text={a.noOrdersText} />}
    </>
  );
}

export function OrderDetailView({ order: o }: { order: OrderRecord }) {
  const router = useLocaleRouter();
  const { a, fmt, locale, oLabel, payLabel, formatDate, formatPrice } = useAdmin();
  const [status, setStatus] = useState(o.status);
  const [paymentStatus, setPaymentStatus] = useState(o.paymentStatus);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [err, setErr] = useState("");
  const [feedback, setFeedback] = useState<SaveResponse | null>(null);
  async function save(e: FormEvent) {
    e.preventDefault();
    setState("saving"); setFeedback(null);
    const res = await postJson<SaveResponse>(`/api/admin/orders/${o.id}`, { status, paymentStatus, note }, locale, "PATCH");
    if (res.ok) { setNote(""); setState("saved"); setFeedback(res.data ?? null); router.refresh(); setTimeout(() => setState("idle"), 2000); }
    else { setState("error"); setErr(res.error ?? ""); }
  }
  const addr = (a: OrderRecord["shippingAddress"]) => [a.line, a.district, a.city, a.postalCode, a.country].filter(Boolean).join(", ");
  return (
    <>
      <div className="admin-top">
        <div>
          <Link href="/yonetim/siparisler" className="btn btn--quiet btn--sm" style={{ paddingLeft: 0 }}><Icon name="arrowLeft" /> {a.nav.orders}</Link>
          <h1 className="mono" style={{ marginTop: 6 }}>{o.number}</h1>
          <div className="row" style={{ marginTop: 8 }}><StatusPill value={o.status} label={oLabel(o.status)} />{o.paymentMode === "test" && <span className="badge badge--amber">{a.testOrderBadge}</span>}<span className="muted" style={{ fontSize: ".85rem" }}>{formatDate(o.createdAt, true)}</span></div>
        </div>
      </div>
      <div className="admin-grid">
        <div>
          <section className="panel">
            <h2>{a.products}</h2>
            <div className="table-wrap"><table className="table">
              <thead><tr><th>{a.oProduct}</th><th>{a.oUnit}</th><th>{a.oQty}</th><th>{a.oTotal}</th></tr></thead>
              <tbody>{o.items.map((i) => <tr key={i.productId}><td>{i.name}</td><td className="mono">{formatPrice(i.unitPrice, o.currency)}</td><td className="mono">{i.qty}</td><td className="mono">{formatPrice(i.lineTotal, o.currency)}</td></tr>)}</tbody>
            </table></div>
            <div className="summary-row summary-total" style={{ maxWidth: 360, marginLeft: "auto" }}><span>{a.subtotal}</span><strong>{formatPrice(o.subtotal, o.currency)}</strong></div>
            {o.discount ? <div className="summary-row" style={{ maxWidth: 360, marginLeft: "auto" }}><span>{fmt(a.promo, { code: o.promoCode ?? "" })}</span><strong>−{formatPrice(o.discount, o.currency)}</strong></div> : null}
            <p className="muted" style={{ fontSize: ".8rem", textAlign: "right" }}>{o.shippingNote}</p>
          </section>
          <section className="panel grid-2">
            <div><h2>{a.delivery}</h2><p>{addr(o.shippingAddress)}</p></div>
            <div><h2>{a.billing}</h2><p>{addr(o.billingAddress)}</p>{o.customer.taxId && <p className="mono muted">{a.taxId} {o.customer.taxId}</p>}</div>
          </section>
          {o.customerNote && <section className="panel"><h2>{a.customerNote}</h2><p>{o.customerNote}</p></section>}
        </div>
        <div>
          <section className="panel">
            <h2>{a.customer}</h2>
            <dl className="kv-list">
              <div><dt>{a.name}</dt><dd>{o.customer.name}</dd></div>
              {o.customer.company && <div><dt>{a.company}</dt><dd>{o.customer.company}</dd></div>}
              <div><dt>{a.email}</dt><dd><a className="accent" href={`mailto:${o.customer.email}?subject=${encodeURIComponent(o.number)}`}>{o.customer.email}</a></dd></div>
              <div><dt>{a.phone}</dt><dd>{o.customer.phone}</dd></div>
              <div><dt>{a.language}</dt><dd>{localeNames[o.locale ?? "tr"]}</dd></div>
              <div><dt>{a.payment}</dt><dd>{o.paymentProvider} · {payLabel(o.paymentStatus)}</dd></div>
            </dl>
          </section>
          <form className="panel stack" onSubmit={save}>
            <h2>{a.updateStatus}</h2>
            <div className="field"><label htmlFor="o-status">{a.fulfilment}</label><select id="o-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as OrderRecord["status"])}>{orderStatuses.map((s) => <option key={s.value} value={s.value}>{oLabel(s.value)}</option>)}</select></div>
            <div className="field"><label htmlFor="o-pay">{a.paymentStatus}</label><select id="o-pay" className="select" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as OrderRecord["paymentStatus"])}>{paymentStatuses.map((s) => <option key={s.value} value={s.value}>{payLabel(s.value)}</option>)}</select></div>
            <div className="field"><label htmlFor="o-note">{a.internalNote}</label><textarea id="o-note" className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></div>
            <p className="hint" style={{ fontSize: ".8rem", color: "var(--text-mute)" }}>{a.orderEmailHint}</p>
            {state === "error" && <div className="notice notice--red"><Icon name="alert" /><span>{err}</span></div>}
            <SaveFeedback res={feedback} notifyList={ORDER_NOTIFY.map((x) => oLabel(x)).join(", ")} />
            <button className="btn btn--primary" disabled={state === "saving"}>{state === "saving" ? <><span className="spinner" /> {a.saving}</> : state === "saved" ? <><Icon name="check" /> {a.saved}</> : a.save}</button>
          </form>
          {o.notes.length > 0 && <section className="panel stack"><h2>{a.notes}</h2>{o.notes.slice().reverse().map((n) => <div key={n.id} className="note-item"><small>{n.author} · {formatDate(n.at, true)}</small>{n.text}</div>)}</section>}
          <section className="panel"><h2>{a.history}</h2><ol className="timeline">{o.history.slice().reverse().map((h, i) => <li key={i}><time>{formatDate(h.at, true)}</time>{h.action} <span className="muted">· {h.by}</span></li>)}</ol></section>
        </div>
      </div>
    </>
  );
}

/* ── Ürün ve stok ──────────────────────────────────────── */
export function ProductsAdminView({ products, canEdit }: { products: CatalogProduct[]; canEdit: boolean }) {
  const { a } = useAdmin();
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">{a.catalog}</span><h1 style={{ marginTop: 8 }}>{a.nav.products}</h1></div></div>
      <div className="notice notice--plain" style={{ marginBottom: 16 }}><Icon name="info" /><span>{a.productsInfo}</span></div>
      {!canEdit && <div className="notice notice--amber" style={{ marginBottom: 16 }}><Icon name="lock" /><span>{a.readOnly}</span></div>}
      <div className="stack">{products.map((p) => <ProductAdminRow key={p.id} p={p} canEdit={canEdit} />)}</div>
    </>
  );
}

function ProductAdminRow({ p, canEdit }: { p: CatalogProduct; canEdit: boolean }) {
  const router = useLocaleRouter();
  const { a, locale } = useAdmin();
  const [mode, setMode] = useState<"price" | "quote">(p.pricing.mode);
  const [amount, setAmount] = useState(p.pricing.mode === "price" ? String(p.pricing.amount) : "");
  const [stock, setStock] = useState<StockStatus>(p.stock);
  const [published, setPublished] = useState(p.published);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  async function save() {
    setState("saving");
    const r = await postJson(`/api/admin/products/${p.id}`, { pricingMode: mode, amount: mode === "price" ? Number(amount) : undefined, stock, published }, locale, "PATCH");
    if (r.ok) { setState("saved"); router.refresh(); setTimeout(() => setState("idle"), 1800); } else setState("error");
  }
  return (
    <div className="panel" style={{ margin: 0 }}>
      <div className="row row--between" style={{ alignItems: "flex-start" }}>
        <div className="stack-sm">
          <strong style={{ color: "var(--text-strong)" }}>{p.name}</strong>
          <span className="muted" style={{ fontSize: ".82rem" }}>{getCategories(locale).find((c) => c.slug === p.category)?.name} · {p.sample ? a.sampleData : a.approvedData} · <Link className="accent" href={`/urunler/${p.slug}`} target="_blank">{a.openPage}</Link></span>
        </div>
        {!published && <span className="badge badge--red">{a.unpublished}</span>}
      </div>
      <div className="row" style={{ marginTop: 14, alignItems: "flex-end" }}>
        <div className="field"><label htmlFor={`m-${p.id}`}>{a.salesType}</label><select id={`m-${p.id}`} className="select" style={{ width: 160 }} value={mode} onChange={(e) => setMode(e.target.value as "price" | "quote")} disabled={!canEdit}><option value="price">{a.priced}</option><option value="quote">{a.quote}</option></select></div>
        {mode === "price" && <div className="field"><label htmlFor={`a-${p.id}`}>{a.price}</label><input id={`a-${p.id}`} className="input" type="number" min={0} style={{ width: 150 }} value={amount} onChange={(e) => setAmount(e.target.value)} disabled={!canEdit} /></div>}
        <div className="field"><label htmlFor={`s-${p.id}`}>{a.stock}</label><select id={`s-${p.id}`} className="select" style={{ width: 190 }} value={stock} onChange={(e) => setStock(e.target.value as StockStatus)} disabled={!canEdit}>{STOCKS.map((s) => <option key={s} value={s}>{stockLabel(s, locale)}</option>)}</select></div>
        <label className="check" htmlFor={`p-${p.id}`} style={{ height: 48, alignItems: "center" }}><input id={`p-${p.id}`} type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} disabled={!canEdit} /><span>{a.published}</span></label>
        {canEdit && <button className="btn btn--ghost" onClick={save} disabled={state === "saving" || (mode === "price" && !(Number(amount) > 0))}>{state === "saving" ? <span className="spinner" /> : state === "saved" ? <><Icon name="check" /> {a.saved}</> : state === "error" ? a.errorRetry : a.save}</button>}
      </div>
    </div>
  );
}

/* ── Mesajlar ──────────────────────────────────────────── */
export function MessagesView({ messages }: { messages: ContactMessage[] }) {
  const router = useLocaleRouter();
  const { a, locale, formatDate } = useAdmin();
  const toggle = async (m: ContactMessage) => { await postJson(`/api/admin/messages/${m.id}`, { handled: !m.handled }, locale, "PATCH"); router.refresh(); };
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">{a.contactEyebrow}</span><h1 style={{ marginTop: 8 }}>{a.nav.messages}</h1></div></div>
      {messages.length === 0 ? <Empty icon="message" title={a.noMessages} text={a.noMessagesText} /> : (
        <div className="stack">{messages.map((m) => (
          <article key={m.id} className="panel" style={{ margin: 0, opacity: m.handled ? 0.65 : 1 }}>
            <div className="row row--between">
              <div className="row"><span className="badge">{m.topic}</span><strong style={{ color: "var(--text-strong)" }}>{m.contact.name}</strong><span className="muted" style={{ fontSize: ".85rem" }}>{m.contact.company}</span></div>
              <span className="muted" style={{ fontSize: ".8rem" }}>{formatDate(m.createdAt, true)}</span>
            </div>
            <p style={{ margin: "12px 0", whiteSpace: "pre-wrap" }}>{m.contact.message}</p>
            <div className="row row--between">
              <span style={{ fontSize: ".85rem" }}><a className="accent" href={`mailto:${m.contact.email}`}>{m.contact.email}</a>{m.contact.phone && ` · ${m.contact.phone}`}{m.productSlug && <> · {a.productRef} <Link className="accent" href={`/urunler/${m.productSlug}`} target="_blank">{m.productSlug}</Link></>}</span>
              <button className="btn btn--ghost btn--sm" onClick={() => toggle(m)}>{m.handled ? a.reopen : <><Icon name="check" /> {a.handled}</>}</button>
            </div>
          </article>
        ))}</div>
      )}
    </>
  );
}

/* ── Ayarlar ve kayıtlar ───────────────────────────────── */
export function SettingsView({ integrations, emailLog, audit }: { integrations: IntegrationStatus; emailLog: EmailLogEntry[]; audit: AuditEntry[] }) {
  const { a, pLabel, oLabel, formatDate } = useAdmin();
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">{a.system}</span><h1 style={{ marginTop: 8 }}>{a.nav.settings}</h1></div></div>
      <div className="admin-grid">
        <div>
          <section className="panel">
            <h2>{a.emailLog}</h2>
            <p className="muted" style={{ fontSize: ".8rem", marginBottom: 10 }}>{a.eLogNote}</p>
            {emailLog.length === 0 ? <p className="muted">{a.noEmailLog}</p> : (
              <div className="table-wrap"><table className="table">
                <thead><tr><th>{a.eTime}</th><th>{a.eKind}</th><th>{a.eTo}</th><th>{a.eSubject}</th><th>{a.eResult}</th></tr></thead>
                <tbody>{emailLog.slice(0, 50).map((e) => <tr key={e.id}><td className="muted" style={{ whiteSpace: "nowrap" }}>{formatDate(e.at, true)}</td><td className="mono" style={{ fontSize: ".78rem" }}>{e.kind}</td><td>{e.to}</td><td>{e.subject}</td><td><span className={`badge ${e.status === "sent" ? "badge--green" : e.status === "failed" ? "badge--red" : "badge--amber"}`} title={e.error}>{e.status === "sent" ? a.eSent : e.status === "failed" ? `${a.eFailed}${e.error ? `: ${e.error}` : ""}` : e.status === "test" ? a.eTest : a.eOff}</span></td></tr>)}</tbody>
              </table></div>
            )}
          </section>
          <section className="panel">
            <h2>{a.audit}</h2>
            {audit.length === 0 ? <p className="muted">{a.noAudit}</p> : (
              <div className="table-wrap"><table className="table">
                <thead><tr><th>{a.eTime}</th><th>{a.aUser}</th><th>{a.aAction}</th><th>{a.aTarget}</th></tr></thead>
                <tbody>{audit.slice(0, 80).map((a) => <tr key={a.id}><td className="muted" style={{ whiteSpace: "nowrap" }}>{formatDate(a.at, true)}</td><td>{a.actor}</td><td className="mono" style={{ fontSize: ".8rem" }}>{a.action}</td><td>{a.target ?? ""}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>
        </div>
        <div>
          <IntegrationPanel s={integrations} />
          <section className="panel">
            <h2>{a.recipients}</h2>
            <dl className="kv-list">
              <div><dt>{a.rProjects}</dt><dd>{integrations.notifyProjects.join(", ") || a.notDefined}</dd></div>
              <div><dt>{a.rOrders}</dt><dd>{integrations.notifyOrders.join(", ") || a.notDefined}</dd></div>
            </dl>
            <p className="muted" style={{ fontSize: ".8rem", marginTop: 10 }}>{a.recipientsNote}</p>
          </section>
          <section className="panel">
            <h2>{a.flows}</h2>
            <p className="muted" style={{ fontSize: ".85rem", marginBottom: 10 }}>{a.flowProject} {projectStatuses.map((s) => pLabel(s.value)).join(" → ")}</p>
            <p className="muted" style={{ fontSize: ".85rem" }}>{a.flowOrder} {orderStatuses.map((s) => oLabel(s.value)).join(" → ")}</p>
          </section>
        </div>
      </div>
    </>
  );
}
