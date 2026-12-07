/**
 * E-posta şablonları — sade, tablo tabanlı HTML (e-posta istemcileriyle uyumlu).
 * Müşteriye giden e-postalar müşterinin arayüz dilinde (tr/en/de) üretilir.
 * Şirkete giden bildirimler Türkçedir ve bilinçli olarak kısa tutulur: mühendislik
 * raporu, iç notlar veya doğrulama kodları e-postaya KONMAZ; panel bağlantısı verilir.
 */
import type { OrderRecord, ProjectRecord } from "../store/types";
import { formatPrice } from "../format";
import { siteConfig } from "../config";
import { fmt, localizePath, type Locale } from "@/i18n/config";
import { serverMessages } from "@/i18n/server-messages";
import { engineText } from "../sizing/text";

export interface MailMessage {
  kind: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /** Sağlayıcı destekliyorsa tekrar denemede mükerrer gönderimi önler (ör. Resend Idempotency-Key) */
  idempotencyKey?: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function layout(title: string, body: string, locale: Locale = "tr") {
  const m = serverMessages(locale).mail;
  return `<!doctype html><html lang="${locale}"><body style="margin:0;background:#f3f5f4;font-family:Segoe UI,Arial,sans-serif;color:#16181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #dfe5e2">
<tr><td style="background:#16181b;padding:20px 28px;color:#e4e7eb;font-size:13px;letter-spacing:4px">EISEN&nbsp;ENERGY</td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 16px;font-size:20px">${esc(title)}</h1>${body}</td></tr>
<tr><td style="padding:16px 28px;background:#f3f5f4;font-size:12px;color:#5b6570">${esc(siteConfig.name)} · ${esc(siteConfig.email)}<br>${esc(fmt(m.footer, { site: siteConfig.name }))}</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (s: string) => `<p style="margin:0 0 12px;line-height:1.55;font-size:15px">${s}</p>`;
const muted = (s: string) => `<span style="color:#5b6570;font-size:13px">${s}</span>`;
const urlFor = (siteUrl: string, path: string, locale: Locale) => `${siteUrl}${localizePath(path, locale)}`;
const loc = (l?: Locale): Locale => l ?? "tr";

/* ── Doğrulama kodu ─────────────────────────────────────────────── */

/**
 * Doğrulama kodu e-postası. Konu satırında kod YOKTUR (e-posta kayıtlarına yalnızca
 * konu yazılır; kod hiçbir kayıtta yer almaz).
 */
export function verificationCodeEmail(p0: Pick<ProjectRecord, "number" | "contact" | "locale">, code: string, ttlMin: number, verificationId: string, sendNo: number): MailMessage {
  const l = loc(p0.locale);
  const m = serverMessages(l).mail;
  const body =
    p(esc(fmt(m.hello, { name: p0.contact.name }))) +
    p(esc(fmt(m.codeIntro, { number: p0.number }))) +
    `<p style="margin:8px 0 18px;font-family:Consolas,monospace;font-size:30px;letter-spacing:8px;font-weight:700">${esc(code)}</p>` +
    p(esc(fmt(m.codeExpiry, { min: ttlMin }))) +
    p(muted(esc(m.codeIgnore))) +
    p(muted(esc(m.codeNever)));
  return {
    kind: "project.verification",
    to: p0.contact.email,
    subject: m.codeSubject,
    html: layout(m.codeTitle, body, l),
    text: `${fmt(m.hello, { name: p0.contact.name })}\n${fmt(m.codeIntro, { number: p0.number })}\n\n${code}\n\n${fmt(m.codeExpiry, { min: ttlMin })}\n${m.codeIgnore}`,
    idempotencyKey: `verify-${verificationId}-${sendNo}`,
  };
}

/** Sipariş öncesi doğrulama kodu (konuda kod yok; kayıtlara kod yazılmaz) */
export function orderVerificationEmail(c: { email: string; name: string; locale?: Locale }, code: string, ttlMin: number, verificationId: string, sendNo: number): MailMessage {
  const l = loc(c.locale);
  const m = serverMessages(l).mail;
  const hello = fmt(m.hello, { name: c.name || "" }).replace(/\s+,/, ",");
  const body =
    p(esc(hello)) + p(esc(m.orderCodeIntro)) +
    `<p style="margin:8px 0 18px;font-family:Consolas,monospace;font-size:30px;letter-spacing:8px;font-weight:700">${esc(code)}</p>` +
    p(esc(fmt(m.codeExpiry, { min: ttlMin }))) + p(muted(esc(m.codeIgnore))) + p(muted(esc(m.codeNever)));
  return {
    kind: "order.verification", to: c.email, subject: m.codeSubject, html: layout(m.codeTitle, body, l),
    text: `${hello}\n${m.orderCodeIntro}\n\n${code}\n\n${fmt(m.codeExpiry, { min: ttlMin })}\n${m.codeIgnore}`,
    idempotencyKey: `order-verify-${verificationId}-${sendNo}`,
  };
}

/* ── Proje ─────────────────────────────────────────────────────── */

/** Doğrulamadan SONRA gönderilen onay: proje numarası + takip numarası */
export function projectReceivedCustomer(p0: ProjectRecord, trackingCode: string, siteUrl: string): MailMessage {
  const l = loc(p0.locale);
  const m = serverMessages(l).mail;
  const trackUrl = urlFor(siteUrl, "/proje-takip", l);
  const link = `<a href="${trackUrl}">${esc(m.trackPage)}</a>`;
  const body =
    p(esc(fmt(m.hello, { name: p0.contact.name }))) +
    p(esc(fmt(m.projectReceived, { number: "" })) + `<strong>${esc(p0.number)}</strong>`) +
    p(`${esc(m.trackingLabel)} <strong style="font-family:monospace;letter-spacing:1px">${esc(trackingCode)}</strong><br>${muted(esc(m.trackingHint).replace("{link}", link))}`) +
    p(`<strong>${esc(m.summaryLabel)}</strong>`) +
    `<ul style="margin:0 0 14px;padding-left:18px;font-size:14px;line-height:1.6">${p0.customerReport.summary.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` +
    p(`${esc(m.approach)} <strong>${esc(p0.customerReport.recommended.technology)} · ${esc(p0.customerReport.recommended.voltage)} · ${esc(p0.customerReport.recommended.capacityRange)}</strong>`) +
    p(esc(m.projectNext));
  return {
    kind: "project.customer",
    to: p0.contact.email,
    subject: fmt(m.projectSubject, { number: p0.number }),
    html: layout(m.projectTitle, body, l),
    text: `${fmt(m.hello, { name: p0.contact.name })}\n${fmt(m.projectReceived, { number: p0.number })}\n${m.trackingLabel} ${trackingCode} (${trackUrl})\n\n${m.summaryLabel}\n${p0.customerReport.summary.slice(0, 5).map((x) => `- ${x}`).join("\n")}\n${m.approach} ${p0.customerReport.recommended.technology} · ${p0.customerReport.recommended.voltage} · ${p0.customerReport.recommended.capacityRange}\n\n${m.projectNext}`,
    idempotencyKey: `project-received-${p0.id}`,
  };
}

/**
 * Şirkete giden bildirim (Türkçe): yalnızca proje numarası, iletişim bilgisi, kullanım alanı
 * ve doğrulama durumu. Şirket raporu e-postaya konmaz; güvenli panel bağlantısı verilir.
 */
export function projectNewCompany(p0: ProjectRecord, to: string, siteUrl: string): MailMessage {
  const link = `${siteUrl}/yonetim/projeler/${p0.id}`;
  const st = serverMessages("tr").status.emailVerification;
  const verification = p0.emailVerification ? st[p0.emailVerification.status] : st.legacy;
  const body =
    p(`Yeni proje talebi: <strong>${esc(p0.number)}</strong>`) +
    p(`${esc(p0.contact.name)}${p0.contact.company ? ` · ${esc(p0.contact.company)}` : ""} · ${esc(p0.contact.email)}${p0.contact.phone ? ` · ${esc(p0.contact.phone)}` : ""}`) +
    p(`E-posta: <strong>${esc(verification)}</strong> · Dil: ${esc((p0.locale ?? "tr").toUpperCase())}`) +
    p(`Kullanım alanı: ${esc(p0.input.useCase ? engineText.tr.useCase[p0.input.useCase] : p0.customerReport.useCaseLabel)} · Güven: ${esc(p0.customerReport.confidence)}`) +
    p(`<a href="${link}" style="display:inline-block;background:#16181b;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Yönetim panelinde aç</a>`) +
    p(muted("Mühendislik raporu yalnızca yetkili girişle panelde görüntülenir."));
  return {
    kind: "project.company",
    to,
    subject: `Yeni proje talebi · ${p0.number}`,
    html: layout("Yeni proje talebi", body),
    text: `Yeni proje talebi ${p0.number}\n${p0.contact.name} <${p0.contact.email}>\nE-posta: ${verification}\nPanel: ${link}`,
    replyTo: p0.contact.email,
    idempotencyKey: `project-company-${p0.id}-${to}`,
  };
}

/**
 * Proje durum güncellemesi — kısa ve yalnızca müşteriye açık aşama bilgisi içerir.
 * İç notlar, mühendislik raporu veya gereksiz kişisel veri eklenmez.
 */
export function projectStatusCustomer(p0: ProjectRecord, siteUrl: string): MailMessage {
  const l = loc(p0.locale);
  const { mail: m, status } = serverMessages(l);
  const st = status.publicStage[p0.status];
  const trackUrl = urlFor(siteUrl, "/proje-takip", l);
  const body =
    p(esc(fmt(m.hello, { name: p0.contact.name }))) +
    p(esc(fmt(m.statusUpdated, { number: p0.number, label: st.label }))) +
    p(esc(st.text)) +
    p(muted(esc(m.statusTrack).replace("{link}", `<a href="${trackUrl}">${esc(m.trackPage)}</a>`)));
  return {
    kind: "project.status",
    to: p0.contact.email,
    subject: fmt(m.statusSubject, { label: st.label, number: p0.number }),
    html: layout(m.statusTitle, body, l),
    text: `${p0.number}: ${st.label}\n${st.text}\n${trackUrl}`,
  };
}

/* ── Sipariş ───────────────────────────────────────────────────── */

function itemsTable(o: OrderRecord, l: Locale) {
  const m = serverMessages(l).mail;
  const rows = o.items
    .map((i) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eef1ef">${esc(i.name)} × ${i.qty}</td><td align="right" style="padding:6px 0;border-bottom:1px solid #eef1ef">${formatPrice(i.lineTotal, o.currency, l)}</td></tr>`)
    .join("");
  return `<table width="100%" style="font-size:14px;margin:8px 0 16px">${rows}<tr><td style="padding-top:8px"><strong>${esc(m.subtotal)}</strong></td><td align="right" style="padding-top:8px"><strong>${formatPrice(o.subtotal, o.currency, l)}</strong></td></tr>${o.discount ? `<tr><td>${esc(m.promo)} (${esc(o.promoCode ?? "")})</td><td align="right">−${formatPrice(o.discount, o.currency, l)}</td></tr><tr><td><strong>${esc(m.total)}</strong></td><td align="right"><strong>${formatPrice(o.total, o.currency, l)}</strong></td></tr>` : ""}<tr><td colspan="2" style="color:#5b6570;font-size:12px;padding-top:4px">${esc(o.shippingNote)}</td></tr></table>`;
}

export function orderReceivedCustomer(o: OrderRecord): MailMessage {
  const l = loc(o.locale);
  const m = serverMessages(l).mail;
  const testNote = o.paymentMode === "test" ? p(`<strong style="color:#a15c00">${esc(m.orderTest)}</strong>`) : "";
  const body = p(esc(fmt(m.hello, { name: o.customer.name }))) + p(esc(fmt(m.orderReceived, { number: "" })) + `<strong>${esc(o.number)}</strong>`) + testNote + itemsTable(o, l) + p(esc(m.orderTrack));
  return { kind: "order.customer", to: o.customer.email, subject: fmt(m.orderSubject, { number: o.number }), html: layout(m.orderTitle, body, l), text: fmt(m.orderReceived, { number: o.number }), idempotencyKey: `order-received-${o.id}` };
}

export function orderNewCompany(o: OrderRecord, to: string, siteUrl: string): MailMessage {
  const link = `${siteUrl}/yonetim/siparisler/${o.id}`;
  const body = p(`Yeni sipariş: <strong>${esc(o.number)}</strong>${o.paymentMode === "test" ? " (TEST)" : ""}`) + p(`${esc(o.customer.name)} · ${esc(o.customer.email)} · ${esc(o.customer.phone)}`) + itemsTable(o, "tr") + p(`<a href="${link}">Yönetim panelinde aç</a>`);
  return { kind: "order.company", to, subject: `Yeni sipariş · ${o.number}`, html: layout("Yeni sipariş", body), text: `Yeni sipariş ${o.number}\nPanel: ${link}`, replyTo: o.customer.email, idempotencyKey: `order-company-${o.id}-${to}` };
}

export function orderStatusCustomer(o: OrderRecord): MailMessage {
  const l = loc(o.locale);
  const { mail: m, status } = serverMessages(l);
  const label = status.order[o.status];
  const body = p(esc(fmt(m.hello, { name: o.customer.name }))) + p(esc(fmt(m.orderStatusUpdated, { number: o.number, label })));
  return { kind: "order.status", to: o.customer.email, subject: fmt(m.orderStatusSubject, { label, number: o.number }), html: layout(m.orderStatusTitle, body, l), text: `${o.number}: ${label}` };
}

/* ── İletişim (şirkete, Türkçe) ────────────────────────────────── */

export function contactCompany(topic: string, c: { name: string; email: string; phone?: string; company?: string; message?: string }, to: string, locale: Locale = "tr"): MailMessage {
  const body = p(`Konu: <strong>${esc(topic)}</strong> · Dil: ${esc(locale.toUpperCase())}`) + p(`${esc(c.name)}${c.company ? ` · ${esc(c.company)}` : ""} · ${esc(c.email)}${c.phone ? ` · ${esc(c.phone)}` : ""}`) + p(esc(c.message ?? "").replace(/\n/g, "<br>"));
  return { kind: "contact.company", to, subject: `İletişim formu · ${topic}`, html: layout("Yeni iletişim mesajı", body), text: `${topic}\n${c.name} <${c.email}>\n${c.message ?? ""}`, replyTo: c.email };
}
