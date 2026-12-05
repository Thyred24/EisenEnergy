"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/components/Icon";
import { StatusPill } from "./AdminShell";
import { formatDate, formatPrice } from "@/lib/format";
import { postJson } from "@/lib/client/api";
import { orderStatuses, paymentStatuses, projectStatuses, publicProjectStage, type AuditEntry, type ContactMessage, type EmailLogEntry, type OrderRecord, type ProjectRecord } from "@/lib/store/types";
import type { CatalogProduct } from "@/lib/services/catalog";
import type { IntegrationStatus } from "@/lib/services/deps";
import { categories, stockLabels, type StockStatus } from "@/content/products";

const pLabel = (v: string) => projectStatuses.find((s) => s.value === v)?.label ?? v;
const oLabel = (v: string) => orderStatuses.find((s) => s.value === v)?.label ?? v;
const payLabel = (v: string) => paymentStatuses.find((s) => s.value === v)?.label ?? v;

function Empty({ icon = "info", title, text }: { icon?: "info" | "cart" | "sparkle" | "message"; title: string; text: string }) {
  return <div className="empty"><span className="icon-badge"><Icon name={icon} /></span><strong>{title}</strong><p>{text}</p></div>;
}

/* ── Giriş ─────────────────────────────────────────────── */
export function LoginView({ devHint }: { devHint?: { email: string; password: string } | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState("loading");
    const r = await postJson("/api/admin/login", { email, password });
    if (r.ok) { router.push("/yonetim"); router.refresh(); return; }
    setState("error"); setErr(r.error ?? "Giriş başarısız.");
  }
  return (
    <div className="login-wrap">
      <form className="login-card stack" onSubmit={submit}>
        <img src="/brand/eisen-lockup.webp" alt="Eisen Energy" width={900} height={752} style={{ width: 150, margin: "0 auto 6px" }} />
        <div style={{ textAlign: "center" }}><span className="eyebrow" style={{ justifyContent: "center" }}>Yönetim paneli</span><p className="muted" style={{ fontSize: ".88rem", marginTop: 8 }}>Yalnızca yetkili şirket personeli içindir.</p></div>
        <div className="field"><label htmlFor="a-email">E-posta</label><input id="a-email" type="email" className="input" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div className="field"><label htmlFor="a-pass">Şifre</label><input id="a-pass" type="password" className="input" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{err}</span></div>}
        <button className="btn btn--primary btn--lg btn--block" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> Giriş yapılıyor…</> : <><Icon name="lock" /> Giriş yap</>}</button>
        {devHint && <div className="notice notice--amber" style={{ fontSize: ".8rem" }}><Icon name="info" /><span><strong>Geliştirme girişi:</strong> {devHint.email} / {devHint.password}<br />ADMIN_USERS tanımlanınca bu hesap devre dışı kalır; yayında hiçbir zaman çalışmaz.</span></div>}
        <Link href="/" className="btn btn--quiet btn--sm" style={{ justifySelf: "center" }}><Icon name="arrowLeft" /> Siteye dön</Link>
      </form>
    </div>
  );
}

/* ── Genel bakış ───────────────────────────────────────── */
export function DashboardView({ projects, orders, messages, integrations }: { projects: ProjectRecord[]; orders: OrderRecord[]; messages: ContactMessage[]; integrations: IntegrationStatus }) {
  const openProjects = projects.filter((p) => !["closed", "accepted"].includes(p.status)).length;
  const newOrders = orders.filter((o) => o.status === "received").length;
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">Genel bakış</span><h1 style={{ marginTop: 8 }}>Hoş geldiniz</h1></div></div>
      <div className="kpis">
        <div className="kpi"><small>Yeni proje</small><b>{projects.filter((p) => p.status === "new").length}</b><span>{openProjects} açık talep</span></div>
        <div className="kpi"><small>Yeni sipariş</small><b>{newOrders}</b><span>{orders.length} toplam</span></div>
        <div className="kpi"><small>Okunmamış mesaj</small><b>{messages.filter((m) => !m.handled).length}</b><span>{messages.length} toplam</span></div>
        <div className="kpi"><small>Ödeme modu</small><b style={{ fontSize: "1.2rem", marginTop: 14 }}>{integrations.payment === "test" ? "Test" : integrations.payment === "live" ? "Canlı" : "Kapalı"}</b><span>{integrations.paymentLabel}</span></div>
      </div>
      <div className="admin-grid" style={{ marginTop: 18 }}>
        <div>
          <section className="panel">
            <h2>Son proje talepleri <Link href="/yonetim/projeler" className="link-arrow" style={{ fontSize: ".85rem" }}>Tümü <Icon name="arrowRight" /></Link></h2>
            {projects.length ? <ProjectTable list={projects.slice(0, 5)} /> : <Empty icon="sparkle" title="Henüz proje talebi yok" text="Proje oluşturucudan gelen talepler burada listelenir." />}
          </section>
          <section className="panel">
            <h2>Son siparişler <Link href="/yonetim/siparisler" className="link-arrow" style={{ fontSize: ".85rem" }}>Tümü <Icon name="arrowRight" /></Link></h2>
            {orders.length ? <OrderTable list={orders.slice(0, 5)} /> : <Empty icon="cart" title="Henüz sipariş yok" text="Misafir ödeme ile oluşturulan siparişler burada listelenir." />}
          </section>
        </div>
        <IntegrationPanel s={integrations} />
      </div>
    </>
  );
}

export function IntegrationPanel({ s }: { s: IntegrationStatus }) {
  const Row = ({ label, ok, text, warn }: { label: string; ok: boolean; text: string; warn?: boolean }) => (
    <div className="integration"><span>{label}</span><span className={`badge ${ok ? "badge--green" : warn ? "badge--amber" : "badge--red"}`}><span className="dot" />{text}</span></div>
  );
  return (
    <section className="panel">
      <h2>Entegrasyon durumu</h2>
      <Row label="E-posta (SMTP)" ok={s.email === "smtp"} warn text={s.email === "smtp" ? "Yapılandırıldı" : s.email === "test" ? "Test modu (gönderilmez)" : "Yapılandırılmadı"} />
      <Row label="Ödeme sağlayıcısı" ok={s.payment === "live"} warn={s.payment === "test"} text={s.payment === "live" ? "Canlı" : s.payment === "test" ? "Test modu" : "Eksik adaptör"} />
      <Row label="Promosyon kodları" ok={s.promotions} warn text={s.promotions ? "Onaylı kural var" : "Tanımlı kural yok"} />
      <Row label="Yapay zekâ yorumlama" ok={s.ai} warn text={s.ai ? "Etkin" : "Kural tabanlı"} />
      <Row label="Veri deposu" ok={s.storage === "redis"} warn={s.storage !== "unavailable"} text={s.storage === "redis" ? "Upstash Redis (kalıcı)" : s.storage === "file" ? "Yerel JSON (yalnızca tek sunucu)" : s.storage === "memory" ? "Bellek (önizleme)" : "Yapılandırılmadı — kayıt alınamaz"} />
      <Row label="Yönetici kullanıcıları" ok={s.adminUsers} warn text={s.adminUsers ? "Tanımlı" : "Geliştirici hesabı"} />
      <Row label="Oturum anahtarı" ok={s.sessionSecret} warn text={s.sessionSecret ? "Tanımlı" : "Geliştirme anahtarı"} />
      <p className="muted" style={{ fontSize: ".8rem", marginTop: 12 }}>Eksik ayarlar için proje kökündeki <code>.env.example</code> dosyasına bakın.</p>
    </section>
  );
}

/* ── Proje talepleri ───────────────────────────────────── */
function ProjectTable({ list }: { list: ProjectRecord[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Proje no</th><th>Müşteri</th><th>Kullanım</th><th>Kapasite</th><th>Durum</th><th>Tarih</th></tr></thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id} className="row-link">
              <td><Link href={`/yonetim/projeler/${p.id}`} className="mono">{p.number}</Link></td>
              <td>{p.contact.name}<div className="muted" style={{ fontSize: ".8rem" }}>{p.contact.company || p.contact.email}</div></td>
              <td>{p.customerReport.useCaseLabel}</td>
              <td className="mono" style={{ fontSize: ".85rem" }}>{p.customerReport.recommended.capacityRange}</td>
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
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const list = useMemo(() => {
    const t = q.trim().toLocaleLowerCase("tr-TR");
    return projects.filter((p) => (status === "all" || p.status === status) && (!t || [p.number, p.contact.name, p.contact.email, p.contact.company ?? "", p.customerReport.useCaseLabel, p.input.description].join(" ").toLocaleLowerCase("tr-TR").includes(t)));
  }, [projects, q, status]);
  return (
    <>
      <div className="admin-top">
        <div><span className="eyebrow">Proje / teklif</span><h1 style={{ marginTop: 8 }}>Proje talepleri</h1></div>
        <a href="/api/admin/export?type=projects" className="btn btn--ghost btn--sm"><Icon name="download" /> CSV dışa aktar</a>
      </div>
      <div className="toolbar">
        <div className="search"><Icon name="search" /><input className="input" type="search" placeholder="Numara, müşteri, e-posta…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Projelerde ara" /></div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Duruma göre filtrele">
          <option value="all">Tüm durumlar</option>
          {projectStatuses.map((s) => <option key={s.value} value={s.value}>{s.label} ({projects.filter((p) => p.status === s.value).length})</option>)}
        </select>
        <span className="muted" style={{ fontSize: ".85rem" }}>{list.length} kayıt</span>
      </div>
      {list.length ? <ProjectTable list={list} /> : <Empty icon="sparkle" title={projects.length ? "Filtreyle eşleşen talep yok" : "Henüz proje talebi yok"} text={projects.length ? "Arama veya durum filtresini değiştirin." : "Ziyaretçiler proje oluşturucudan teklif istediğinde talepler burada görünür."} />}
    </>
  );
}

interface SaveResponse { ok: boolean; statusChanged?: boolean; email?: { status: "sent" | "not_configured" | "failed" | "test"; error?: string; to: string } | null }

/** Kaydetme sonrası durum: kayıt her zaman saklanır; e-posta sonucu ayrıca ve açıkça gösterilir */
function SaveFeedback({ res }: { res: SaveResponse | null }) {
  if (!res) return null;
  if (!res.statusChanged) return <div className="notice notice--plain" role="status"><Icon name="check" /><span>Değişiklikler kaydedildi. Durum değişmediği için müşteriye e-posta gönderilmedi.</span></div>;
  const e = res.email;
  if (!e) return null;
  if (e.status === "sent") return <div className="notice" role="status"><Icon name="mail" /><span>Durum kaydedildi ve müşteriye ({e.to}) kısa durum e-postası gönderildi.</span></div>;
  if (e.status === "test") return <div className="notice notice--amber" role="status"><Icon name="info" /><span>Durum kaydedildi. <strong>Test modu:</strong> e-posta gönderilmedi; ileti sunucudaki <code>.data/outbox</code> klasörüne yazıldı.</span></div>;
  if (e.status === "not_configured") return <div className="notice notice--amber" role="alert"><Icon name="alert" /><span>Durum kaydedildi ancak <strong>müşteriye e-posta gönderilemedi: SMTP yapılandırılmamış.</strong> Müşteriyi başka bir kanaldan bilgilendirin veya SMTP ayarlarını tamamlayın.</span></div>;
  return <div className="notice notice--red" role="alert"><Icon name="alert" /><span>Durum kaydedildi ancak <strong>e-posta gönderimi başarısız oldu</strong>{e.error ? ` (${e.error})` : ""}. Ayrıntılar “Ayarlar ve kayıtlar” sayfasında.</span></div>;
}

export function ProjectDetailView({ project: p, actor }: { project: ProjectRecord; actor: string }) {
  const router = useRouter();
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
    const res = await postJson<SaveResponse>(`/api/admin/projects/${p.id}`, { status, assignee, note }, "PATCH");
    if (res.ok) { setNote(""); setState("saved"); setFeedback(res.data ?? null); router.refresh(); setTimeout(() => setState("idle"), 2000); }
    else { setState("error"); setErr(res.error ?? ""); }
  }

  return (
    <>
      <div className="admin-top">
        <div>
          <Link href="/yonetim/projeler" className="btn btn--quiet btn--sm" style={{ paddingLeft: 0 }}><Icon name="arrowLeft" /> Proje talepleri</Link>
          <h1 className="mono" style={{ marginTop: 6 }}>{p.number}</h1>
          <div className="row" style={{ marginTop: 8 }}><StatusPill value={p.status} label={pLabel(p.status)} /><span className="muted" style={{ fontSize: ".85rem" }}>{formatDate(p.createdAt, true)} · yorumlama: {p.interpretMode === "ai" ? "yapay zekâ" : p.interpretMode === "rules" ? "kural tabanlı" : "manuel"}</span></div>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => {
          const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
          const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${p.number}.json`; a.click(); URL.revokeObjectURL(a.href);
        }}><Icon name="download" /> JSON indir</button>
      </div>
      <div className="admin-grid">
        <div>
          <section className="panel">
            <div className="tabs" role="tablist">
              <button role="tab" aria-selected={tab === "company"} onClick={() => setTab("company")}>Mühendislik raporu</button>
              <button role="tab" aria-selected={tab === "customer"} onClick={() => setTab("customer")}>Müşteri özeti</button>
              <button role="tab" aria-selected={tab === "input"} onClick={() => setTab("input")}>Ziyaretçi girdileri</button>
            </div>
            {tab === "company" && (
              <div className="stack">
                <div className="internal-banner"><Icon name="lock" /> ŞİRKET İÇİ — müşteriye gösterilmez · {c.reviewStatus} · Taslak, üretime hazır tasarım değildir</div>
                {c.riskFlags.length > 0 && <div className="notice notice--amber"><Icon name="alert" /><div>{c.riskFlags.map((f) => <div key={f}>{f}</div>)}</div></div>}
                <h3 className="eyebrow">Paket taslağı</h3>
                <dl className="kv-list">{c.packDraft.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>
                <h3 className="eyebrow" style={{ marginTop: 10 }}>Bileşen listesi</h3>
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>Bileşen</th><th>Miktar</th><th>Teknik gereksinim</th><th>Durum</th></tr></thead>
                  <tbody>{c.components.map((x) => <tr key={x.item}><td style={{ fontWeight: 600, color: "var(--text-strong)" }}>{x.item}</td><td className="mono">{x.qty}</td><td>{x.requirement}</td><td><span className={`badge ${x.status === "veri yok" ? "badge--red" : x.status === "doğrulanmalı" ? "badge--amber" : ""}`}>{x.status}</span></td></tr>)}</tbody>
                </table></div>
                <h3 className="eyebrow" style={{ marginTop: 10 }}>Hesaplamalar</h3>
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>Büyüklük</th><th>Değer</th><th>Formül</th></tr></thead>
                  <tbody>{c.calculations.map((x) => <tr key={x.label}><td>{x.label}</td><td className="mono">{x.value}</td><td className="mono muted" style={{ fontSize: ".8rem" }}>{x.formula ?? ""}</td></tr>)}</tbody>
                </table></div>
                <div className="grid-2" style={{ gap: 14 }}>
                  <div><h3 className="eyebrow">Varsayımlar</h3><ul className="ul-check" style={{ marginTop: 10 }}>{c.assumptions.map((x) => <li key={x}><Icon name="info" /><span>{x}</span></li>)}</ul></div>
                  <div><h3 className="eyebrow">Sınırlar</h3><ul className="ul-check" style={{ marginTop: 10 }}>{c.limits.map((x) => <li key={x}><Icon name="alert" /><span>{x}</span></li>)}</ul></div>
                  <div><h3 className="eyebrow">Eksik bilgiler</h3><ul className="ul-check" style={{ marginTop: 10 }}>{(c.missing.length ? c.missing : ["Eksik bilgi tespit edilmedi."]).map((x) => <li key={x}><Icon name="chevronRight" /><span>{x}</span></li>)}</ul></div>
                  <div><h3 className="eyebrow">Uyumluluk notları</h3><ul className="ul-check" style={{ marginTop: 10 }}>{c.compatibility.map((x) => <li key={x}><Icon name="chevronRight" /><span>{x}</span></li>)}</ul></div>
                </div>
                <dl className="kv-list"><div><dt>Maliyet</dt><dd>{c.costNote}</dd></div><div><dt>Tedarik / üretim</dt><dd>{c.supplyNote}</dd></div></dl>
              </div>
            )}
            {tab === "customer" && (
              <div className="stack">
                <div className="notice notice--plain"><Icon name="info" /><span>Müşterinin sonuç ekranında gördüğü özet (bilgi düzeyi: {r.confidence}).</span></div>
                <dl className="kv-list">
                  <div><dt>Teknoloji</dt><dd>{r.recommended.technology}</dd></div>
                  <div><dt>Gerilim</dt><dd>{r.recommended.voltage}</dd></div>
                  {r.recommended.usableEnergy && <div><dt>Kullanılabilir enerji</dt><dd>{r.recommended.usableEnergy}</dd></div>}
                  <div><dt>Nominal kapasite</dt><dd>{r.recommended.capacityRange} — {r.recommended.capacityNote}</dd></div>
                  {r.recommended.inverter && <div><dt>İnverter</dt><dd>{r.recommended.inverter.label} — {r.recommended.inverter.detail}</dd></div>}
                  <div><dt>Güç</dt><dd>{r.recommended.powerNote}</dd></div>
                </dl>
                <h3 className="eyebrow">Özet</h3><ul className="ul-check">{r.summary.map((x) => <li key={x}><Icon name="chevronRight" /><span>{x}</span></li>)}</ul>
                <h3 className="eyebrow">Ekipman</h3><ul className="ul-check">{r.recommended.equipment.map((x) => <li key={x.name}><Icon name="check" /><span><strong>{x.name}</strong> — {x.reason}</span></li>)}</ul>
                <h3 className="eyebrow">Doğrulanacaklar</h3><ul className="ul-check">{r.toVerify.map((x) => <li key={x}><Icon name="alert" /><span>{x}</span></li>)}</ul>
              </div>
            )}
            {tab === "input" && (
              <div className="stack">
                <h3 className="eyebrow">Özgün ihtiyaç metni</h3>
                <blockquote className="note-item" style={{ whiteSpace: "pre-wrap" }}>{p.input.description || "—"}</blockquote>
                <h3 className="eyebrow">Yapılandırılmış girdiler</h3>
                <dl className="kv-list">{c.inputsUsed.map((x) => <div key={x.label}><dt>{x.label}</dt><dd>{x.value}</dd></div>)}</dl>
                {p.input.loads.length > 0 && (
                  <div className="table-wrap"><table className="table">
                    <thead><tr><th>Cihaz</th><th>Güç</th><th>Adet</th><th>Saat/gün</th></tr></thead>
                    <tbody>{p.input.loads.map((l) => <tr key={l.id}><td>{l.name || "—"}</td><td className="mono">{l.watts ?? "—"} W</td><td className="mono">{l.qty}</td><td className="mono">{l.hoursPerDay ?? "—"}</td></tr>)}</tbody>
                  </table></div>
                )}
              </div>
            )}
          </section>
        </div>
        <div>
          <section className="panel">
            <h2>Müşteri</h2>
            <dl className="kv-list">
              <div><dt>Ad</dt><dd>{p.contact.name}</dd></div>
              {p.contact.company && <div><dt>Firma</dt><dd>{p.contact.company}</dd></div>}
              <div><dt>E-posta</dt><dd><a href={`mailto:${p.contact.email}?subject=${encodeURIComponent(p.number)}`} className="accent">{p.contact.email}</a></dd></div>
              {p.contact.phone && <div><dt>Telefon</dt><dd><a href={`tel:${p.contact.phone}`}>{p.contact.phone}</a></dd></div>}
              {p.contact.city && <div><dt>Şehir</dt><dd>{p.contact.city}</dd></div>}
              {p.contact.message && <div><dt>Mesaj</dt><dd style={{ whiteSpace: "pre-wrap" }}>{p.contact.message}</dd></div>}
            </dl>
          </section>
          <form className="panel stack" onSubmit={save}>
            <h2>Teklif süreci</h2>
            <div className="field">
              <label htmlFor="p-status">Durum</label>
              <select id="p-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as ProjectRecord["status"])} aria-describedby="p-status-public">{projectStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
              <span className="hint" id="p-status-public">Müşterinin takip ekranında göreceği: <strong>{publicProjectStage[status].label}</strong>{status !== p.status ? " · kaydedince müşteriye kısa e-posta gider" : ""}{!p.trackingHash ? " · bu eski kayıtta takip numarası yok" : ""}</span>
            </div>
            <div className="field"><label htmlFor="p-assignee">Sorumlu</label><input id="p-assignee" className="input" value={assignee} placeholder={actor} onChange={(e) => setAssignee(e.target.value)} /></div>
            <div className="field"><label htmlFor="p-note">Şirket içi not</label><textarea id="p-note" className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Yalnızca ekip görür · müşteriye gönderilmez" /></div>
            {state === "error" && <div className="notice notice--red"><Icon name="alert" /><span>{err}</span></div>}
            <SaveFeedback res={feedback} />
            <button className="btn btn--primary" disabled={state === "saving"}>{state === "saving" ? <><span className="spinner" /> Kaydediliyor…</> : state === "saved" ? <><Icon name="check" /> Kaydedildi</> : "Kaydet"}</button>
          </form>
          <section className="panel stack">
            <h2>Notlar</h2>
            {p.notes.length ? p.notes.slice().reverse().map((n) => <div key={n.id} className="note-item"><small>{n.author} · {formatDate(n.at, true)}</small>{n.text}</div>) : <p className="muted" style={{ fontSize: ".88rem" }}>Henüz not yok.</p>}
          </section>
          <section className="panel">
            <h2>Geçmiş</h2>
            <ol className="timeline">{p.history.slice().reverse().map((h, i) => <li key={i}><time>{formatDate(h.at, true)}</time>{h.action} <span className="muted">· {h.by}</span></li>)}</ol>
          </section>
        </div>
      </div>
    </>
  );
}

/* ── Siparişler ────────────────────────────────────────── */
function OrderTable({ list }: { list: OrderRecord[] }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead><tr><th>Sipariş no</th><th>Müşteri</th><th>Tutar</th><th>Ödeme</th><th>Durum</th><th>Tarih</th></tr></thead>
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
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const list = useMemo(() => {
    const t = q.trim().toLocaleLowerCase("tr-TR");
    return orders.filter((o) => (status === "all" || o.status === status) && (!t || [o.number, o.customer.name, o.customer.email, o.customer.phone, o.shippingAddress.city].join(" ").toLocaleLowerCase("tr-TR").includes(t)));
  }, [orders, q, status]);
  return (
    <>
      <div className="admin-top">
        <div><span className="eyebrow">E-ticaret</span><h1 style={{ marginTop: 8 }}>Siparişler</h1></div>
        <a href="/api/admin/export?type=orders" className="btn btn--ghost btn--sm"><Icon name="download" /> CSV dışa aktar</a>
      </div>
      <div className="toolbar">
        <div className="search"><Icon name="search" /><input className="input" type="search" placeholder="Numara, müşteri, şehir…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Siparişlerde ara" /></div>
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Duruma göre filtrele">
          <option value="all">Tüm durumlar</option>
          {orderStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <span className="muted" style={{ fontSize: ".85rem" }}>{list.length} kayıt</span>
      </div>
      {list.length ? <OrderTable list={list} /> : <Empty icon="cart" title={orders.length ? "Filtreyle eşleşen sipariş yok" : "Henüz sipariş yok"} text="Misafir ödeme akışından gelen siparişler burada listelenir." />}
    </>
  );
}

export function OrderDetailView({ order: o }: { order: OrderRecord }) {
  const router = useRouter();
  const [status, setStatus] = useState(o.status);
  const [paymentStatus, setPaymentStatus] = useState(o.paymentStatus);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [err, setErr] = useState("");
  const [feedback, setFeedback] = useState<SaveResponse | null>(null);
  async function save(e: FormEvent) {
    e.preventDefault();
    setState("saving"); setFeedback(null);
    const res = await postJson<SaveResponse>(`/api/admin/orders/${o.id}`, { status, paymentStatus, note }, "PATCH");
    if (res.ok) { setNote(""); setState("saved"); setFeedback(res.data ?? null); router.refresh(); setTimeout(() => setState("idle"), 2000); }
    else { setState("error"); setErr(res.error ?? ""); }
  }
  const addr = (a: OrderRecord["shippingAddress"]) => [a.line, a.district, a.city, a.postalCode, a.country].filter(Boolean).join(", ");
  return (
    <>
      <div className="admin-top">
        <div>
          <Link href="/yonetim/siparisler" className="btn btn--quiet btn--sm" style={{ paddingLeft: 0 }}><Icon name="arrowLeft" /> Siparişler</Link>
          <h1 className="mono" style={{ marginTop: 6 }}>{o.number}</h1>
          <div className="row" style={{ marginTop: 8 }}><StatusPill value={o.status} label={oLabel(o.status)} />{o.paymentMode === "test" && <span className="badge badge--amber">Test siparişi — ödeme alınmadı</span>}<span className="muted" style={{ fontSize: ".85rem" }}>{formatDate(o.createdAt, true)}</span></div>
        </div>
      </div>
      <div className="admin-grid">
        <div>
          <section className="panel">
            <h2>Ürünler</h2>
            <div className="table-wrap"><table className="table">
              <thead><tr><th>Ürün</th><th>Birim</th><th>Adet</th><th>Tutar</th></tr></thead>
              <tbody>{o.items.map((i) => <tr key={i.productId}><td>{i.name}</td><td className="mono">{formatPrice(i.unitPrice, o.currency)}</td><td className="mono">{i.qty}</td><td className="mono">{formatPrice(i.lineTotal, o.currency)}</td></tr>)}</tbody>
            </table></div>
            <div className="summary-row summary-total" style={{ maxWidth: 360, marginLeft: "auto" }}><span>Ara toplam</span><strong>{formatPrice(o.subtotal, o.currency)}</strong></div>
            {o.discount ? <div className="summary-row" style={{ maxWidth: 360, marginLeft: "auto" }}><span>Promosyon ({o.promoCode})</span><strong>−{formatPrice(o.discount, o.currency)}</strong></div> : null}
            <p className="muted" style={{ fontSize: ".8rem", textAlign: "right" }}>{o.shippingNote}</p>
          </section>
          <section className="panel grid-2">
            <div><h2>Teslimat</h2><p>{addr(o.shippingAddress)}</p></div>
            <div><h2>Fatura</h2><p>{addr(o.billingAddress)}</p>{o.customer.taxId && <p className="mono muted">VKN/TCKN: {o.customer.taxId}</p>}</div>
          </section>
          {o.customerNote && <section className="panel"><h2>Müşteri notu</h2><p>{o.customerNote}</p></section>}
        </div>
        <div>
          <section className="panel">
            <h2>Müşteri</h2>
            <dl className="kv-list">
              <div><dt>Ad</dt><dd>{o.customer.name}</dd></div>
              {o.customer.company && <div><dt>Firma</dt><dd>{o.customer.company}</dd></div>}
              <div><dt>E-posta</dt><dd><a className="accent" href={`mailto:${o.customer.email}?subject=${encodeURIComponent(o.number)}`}>{o.customer.email}</a></dd></div>
              <div><dt>Telefon</dt><dd>{o.customer.phone}</dd></div>
              <div><dt>Ödeme</dt><dd>{o.paymentProvider} · {payLabel(o.paymentStatus)}</dd></div>
            </dl>
          </section>
          <form className="panel stack" onSubmit={save}>
            <h2>Durum güncelle</h2>
            <div className="field"><label htmlFor="o-status">Hazırlık / teslimat</label><select id="o-status" className="select" value={status} onChange={(e) => setStatus(e.target.value as OrderRecord["status"])}>{orderStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
            <div className="field"><label htmlFor="o-pay">Ödeme durumu</label><select id="o-pay" className="select" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as OrderRecord["paymentStatus"])}>{paymentStatuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></div>
            <div className="field"><label htmlFor="o-note">Şirket içi not</label><textarea id="o-note" className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></div>
            <p className="hint" style={{ fontSize: ".8rem", color: "var(--text-mute)" }}>Hazırlık/teslimat durumu değiştiğinde müşteriye kısa bir e-posta gönderilir. Not ve ödeme durumu değişiklikleri e-posta göndermez.</p>
            {state === "error" && <div className="notice notice--red"><Icon name="alert" /><span>{err}</span></div>}
            <SaveFeedback res={feedback} />
            <button className="btn btn--primary" disabled={state === "saving"}>{state === "saving" ? <><span className="spinner" /> Kaydediliyor…</> : state === "saved" ? <><Icon name="check" /> Kaydedildi</> : "Kaydet"}</button>
          </form>
          {o.notes.length > 0 && <section className="panel stack"><h2>Notlar</h2>{o.notes.slice().reverse().map((n) => <div key={n.id} className="note-item"><small>{n.author} · {formatDate(n.at, true)}</small>{n.text}</div>)}</section>}
          <section className="panel"><h2>Geçmiş</h2><ol className="timeline">{o.history.slice().reverse().map((h, i) => <li key={i}><time>{formatDate(h.at, true)}</time>{h.action} <span className="muted">· {h.by}</span></li>)}</ol></section>
        </div>
      </div>
    </>
  );
}

/* ── Ürün ve stok ──────────────────────────────────────── */
export function ProductsAdminView({ products, canEdit }: { products: CatalogProduct[]; canEdit: boolean }) {
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">Katalog</span><h1 style={{ marginTop: 8 }}>Ürün ve stok</h1></div></div>
      <div className="notice notice--plain" style={{ marginBottom: 16 }}><Icon name="info" /><span>Fiyat, satış şekli, stok durumu ve yayın durumu buradan güncellenir. Ürün metinleri, teknik tablolar ve yeni ürünler şimdilik <code>src/content/products.ts</code> dosyasından yönetilir; CMS/veritabanı bağlandığında bu ekrana taşınacaktır.</span></div>
      {!canEdit && <div className="notice notice--amber" style={{ marginBottom: 16 }}><Icon name="lock" /><span>Mühendis rolüyle ürün bilgileri yalnızca görüntülenebilir.</span></div>}
      <div className="stack">{products.map((p) => <ProductAdminRow key={p.id} p={p} canEdit={canEdit} />)}</div>
    </>
  );
}

function ProductAdminRow({ p, canEdit }: { p: CatalogProduct; canEdit: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"price" | "quote">(p.pricing.mode);
  const [amount, setAmount] = useState(p.pricing.mode === "price" ? String(p.pricing.amount) : "");
  const [stock, setStock] = useState<StockStatus>(p.stock);
  const [published, setPublished] = useState(p.published);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  async function save() {
    setState("saving");
    const r = await postJson(`/api/admin/products/${p.id}`, { pricingMode: mode, amount: mode === "price" ? Number(amount) : undefined, stock, published }, "PATCH");
    if (r.ok) { setState("saved"); router.refresh(); setTimeout(() => setState("idle"), 1800); } else setState("error");
  }
  return (
    <div className="panel" style={{ margin: 0 }}>
      <div className="row row--between" style={{ alignItems: "flex-start" }}>
        <div className="stack-sm">
          <strong style={{ color: "var(--text-strong)" }}>{p.name}</strong>
          <span className="muted" style={{ fontSize: ".82rem" }}>{categories.find((c) => c.slug === p.category)?.name} · {p.sample ? "örnek veri" : "onaylı veri"} · <Link className="accent" href={`/urunler/${p.slug}`} target="_blank">sayfayı aç</Link></span>
        </div>
        {!published && <span className="badge badge--red">Yayında değil</span>}
      </div>
      <div className="row" style={{ marginTop: 14, alignItems: "flex-end" }}>
        <div className="field"><label htmlFor={`m-${p.id}`}>Satış şekli</label><select id={`m-${p.id}`} className="select" style={{ width: 160 }} value={mode} onChange={(e) => setMode(e.target.value as "price" | "quote")} disabled={!canEdit}><option value="price">Fiyatlı</option><option value="quote">Teklif ile</option></select></div>
        {mode === "price" && <div className="field"><label htmlFor={`a-${p.id}`}>Fiyat</label><input id={`a-${p.id}`} className="input" type="number" min={0} style={{ width: 150 }} value={amount} onChange={(e) => setAmount(e.target.value)} disabled={!canEdit} /></div>}
        <div className="field"><label htmlFor={`s-${p.id}`}>Stok</label><select id={`s-${p.id}`} className="select" style={{ width: 190 }} value={stock} onChange={(e) => setStock(e.target.value as StockStatus)} disabled={!canEdit}>{(Object.keys(stockLabels) as StockStatus[]).map((s) => <option key={s} value={s}>{stockLabels[s]}</option>)}</select></div>
        <label className="check" htmlFor={`p-${p.id}`} style={{ height: 48, alignItems: "center" }}><input id={`p-${p.id}`} type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} disabled={!canEdit} /><span>Yayında</span></label>
        {canEdit && <button className="btn btn--ghost" onClick={save} disabled={state === "saving" || (mode === "price" && !(Number(amount) > 0))}>{state === "saving" ? <span className="spinner" /> : state === "saved" ? <><Icon name="check" /> Kaydedildi</> : state === "error" ? "Hata — tekrar dene" : "Kaydet"}</button>}
      </div>
    </div>
  );
}

/* ── Mesajlar ──────────────────────────────────────────── */
export function MessagesView({ messages }: { messages: ContactMessage[] }) {
  const router = useRouter();
  const toggle = async (m: ContactMessage) => { await postJson(`/api/admin/messages/${m.id}`, { handled: !m.handled }, "PATCH"); router.refresh(); };
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">İletişim</span><h1 style={{ marginTop: 8 }}>Mesajlar</h1></div></div>
      {messages.length === 0 ? <Empty icon="message" title="Henüz mesaj yok" text="İletişim formundan gelen mesajlar burada listelenir." /> : (
        <div className="stack">{messages.map((m) => (
          <article key={m.id} className="panel" style={{ margin: 0, opacity: m.handled ? 0.65 : 1 }}>
            <div className="row row--between">
              <div className="row"><span className="badge">{m.topic}</span><strong style={{ color: "var(--text-strong)" }}>{m.contact.name}</strong><span className="muted" style={{ fontSize: ".85rem" }}>{m.contact.company}</span></div>
              <span className="muted" style={{ fontSize: ".8rem" }}>{formatDate(m.createdAt, true)}</span>
            </div>
            <p style={{ margin: "12px 0", whiteSpace: "pre-wrap" }}>{m.contact.message}</p>
            <div className="row row--between">
              <span style={{ fontSize: ".85rem" }}><a className="accent" href={`mailto:${m.contact.email}`}>{m.contact.email}</a>{m.contact.phone && ` · ${m.contact.phone}`}{m.productSlug && <> · ürün: <Link className="accent" href={`/urunler/${m.productSlug}`} target="_blank">{m.productSlug}</Link></>}</span>
              <button className="btn btn--ghost btn--sm" onClick={() => toggle(m)}>{m.handled ? "Yeniden aç" : <><Icon name="check" /> Yanıtlandı</>}</button>
            </div>
          </article>
        ))}</div>
      )}
    </>
  );
}

/* ── Ayarlar ve kayıtlar ───────────────────────────────── */
export function SettingsView({ integrations, emailLog, audit }: { integrations: IntegrationStatus; emailLog: EmailLogEntry[]; audit: AuditEntry[] }) {
  return (
    <>
      <div className="admin-top"><div><span className="eyebrow">Sistem</span><h1 style={{ marginTop: 8 }}>Ayarlar ve kayıtlar</h1></div></div>
      <div className="admin-grid">
        <div>
          <section className="panel">
            <h2>E-posta gönderim kayıtları</h2>
            {emailLog.length === 0 ? <p className="muted">Henüz e-posta olayı yok.</p> : (
              <div className="table-wrap"><table className="table">
                <thead><tr><th>Zaman</th><th>Tür</th><th>Alıcı</th><th>Konu</th><th>Sonuç</th></tr></thead>
                <tbody>{emailLog.slice(0, 50).map((e) => <tr key={e.id}><td className="muted" style={{ whiteSpace: "nowrap" }}>{formatDate(e.at, true)}</td><td className="mono" style={{ fontSize: ".78rem" }}>{e.kind}</td><td>{e.to}</td><td>{e.subject}</td><td><span className={`badge ${e.status === "sent" ? "badge--green" : e.status === "failed" ? "badge--red" : "badge--amber"}`} title={e.error}>{e.status === "sent" ? "Gönderildi" : e.status === "failed" ? `Hata${e.error ? `: ${e.error}` : ""}` : e.status === "test" ? "Test (gönderilmedi)" : "SMTP yapılandırılmadı"}</span></td></tr>)}</tbody>
              </table></div>
            )}
          </section>
          <section className="panel">
            <h2>İşlem kayıtları</h2>
            {audit.length === 0 ? <p className="muted">Henüz kayıt yok.</p> : (
              <div className="table-wrap"><table className="table">
                <thead><tr><th>Zaman</th><th>Kullanıcı</th><th>İşlem</th><th>Hedef</th></tr></thead>
                <tbody>{audit.slice(0, 80).map((a) => <tr key={a.id}><td className="muted" style={{ whiteSpace: "nowrap" }}>{formatDate(a.at, true)}</td><td>{a.actor}</td><td className="mono" style={{ fontSize: ".8rem" }}>{a.action}</td><td>{a.target ?? ""}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>
        </div>
        <div>
          <IntegrationPanel s={integrations} />
          <section className="panel">
            <h2>Bildirim alıcıları</h2>
            <dl className="kv-list">
              <div><dt>Proje talepleri</dt><dd>{integrations.notifyProjects.join(", ") || "Tanımlı değil"}</dd></div>
              <div><dt>Siparişler</dt><dd>{integrations.notifyOrders.join(", ") || "Tanımlı değil"}</dd></div>
            </dl>
            <p className="muted" style={{ fontSize: ".8rem", marginTop: 10 }}>NOTIFY_PROJECTS_TO ve NOTIFY_ORDERS_TO ortam değişkenleriyle değiştirilir.</p>
          </section>
          <section className="panel">
            <h2>Durum akışları</h2>
            <p className="muted" style={{ fontSize: ".85rem", marginBottom: 10 }}>Proje: {projectStatuses.map((s) => s.label).join(" → ")}</p>
            <p className="muted" style={{ fontSize: ".85rem" }}>Sipariş: {orderStatuses.map((s) => s.label).join(" → ")}</p>
          </section>
        </div>
      </div>
    </>
  );
}
