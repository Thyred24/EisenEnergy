/** E-posta şablonları — sade, tablo tabanlı HTML (e-posta istemcileriyle uyumlu). */
import { publicProjectStage, type OrderRecord, type ProjectRecord } from "../store/types";
import { formatPrice } from "../format";
import { siteConfig } from "../config";

export interface MailMessage {
  kind: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function layout(title: string, body: string) {
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#f3f5f4;font-family:Segoe UI,Arial,sans-serif;color:#16181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #dfe5e2">
<tr><td style="background:#16181b;padding:20px 28px;color:#e4e7eb;font-size:13px;letter-spacing:4px">EISEN&nbsp;ENERGY</td></tr>
<tr><td style="padding:28px"><h1 style="margin:0 0 16px;font-size:20px">${esc(title)}</h1>${body}</td></tr>
<tr><td style="padding:16px 28px;background:#f3f5f4;font-size:12px;color:#5b6570">${esc(siteConfig.name)} · ${esc(siteConfig.email)}</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (s: string) => `<p style="margin:0 0 12px;line-height:1.55;font-size:15px">${s}</p>`;

export function projectReceivedCustomer(p0: ProjectRecord, trackingCode: string, siteUrl: string): MailMessage {
  const body =
    p(`Merhaba ${esc(p0.contact.name)},`) +
    p(`Proje talebiniz alındı. Proje numaranız: <strong>${esc(p0.number)}</strong>`) +
    p(`Takip numaranız: <strong style="font-family:monospace;letter-spacing:1px">${esc(trackingCode)}</strong><br><span style="color:#5b6570;font-size:13px">Projenizin aşamasını <a href="${siteUrl}/proje-takip">${esc(siteUrl.replace(/^https?:\/\//, ""))}/proje-takip</a> sayfasından bu numarayla görebilirsiniz. Numarayı kimseyle paylaşmayın.</span>`) +
    p("Mühendislik ekibimiz ön değerlendirmenizi inceleyecek ve gerekirse ek bilgi için sizinle iletişime geçecektir. Paylaşılan öneri bir ön değerlendirmedir; kesin sistem tasarımı mühendis incelemesinden sonra yapılır.") +
    p(`<span style="color:#5b6570;font-size:13px">Önerilen yaklaşım: ${esc(p0.customerReport.recommended.technology)} · ${esc(p0.customerReport.recommended.voltage)} · ${esc(p0.customerReport.recommended.capacityRange)}</span>`);
  return {
    kind: "project.customer",
    to: p0.contact.email,
    subject: `Proje talebiniz alındı · ${p0.number}`,
    html: layout("Proje talebiniz alındı", body),
    text: `Merhaba ${p0.contact.name},\nProje talebiniz alındı. Proje numaranız: ${p0.number}\nTakip numaranız: ${trackingCode} (${siteUrl}/proje-takip)\nMühendislik ekibimiz talebinizi inceleyecektir.`,
  };
}

/** Şirkete giden bildirim: şirket raporu e-postaya konmaz, güvenli panel bağlantısı verilir */
export function projectNewCompany(p0: ProjectRecord, to: string, siteUrl: string): MailMessage {
  const link = `${siteUrl}/yonetim/projeler/${p0.id}`;
  const body =
    p(`Yeni proje talebi: <strong>${esc(p0.number)}</strong>`) +
    p(`${esc(p0.contact.name)}${p0.contact.company ? ` · ${esc(p0.contact.company)}` : ""} · ${esc(p0.contact.email)}${p0.contact.phone ? ` · ${esc(p0.contact.phone)}` : ""}`) +
    p(`Kullanım alanı: ${esc(p0.customerReport.useCaseLabel)} · Güven: ${esc(p0.customerReport.confidence)}`) +
    p(`<a href="${link}" style="display:inline-block;background:#16181b;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none">Yönetim panelinde aç</a>`) +
    p(`<span style="color:#5b6570;font-size:13px">Mühendislik raporu yalnızca yetkili girişle panelde görüntülenir.</span>`);
  return {
    kind: "project.company",
    to,
    subject: `Yeni proje talebi · ${p0.number}`,
    html: layout("Yeni proje talebi", body),
    text: `Yeni proje talebi ${p0.number}\n${p0.contact.name} <${p0.contact.email}>\nPanel: ${link}`,
    replyTo: p0.contact.email,
  };
}

function itemsTable(o: OrderRecord) {
  const rows = o.items
    .map((i) => `<tr><td style="padding:6px 0;border-bottom:1px solid #eef1ef">${esc(i.name)} × ${i.qty}</td><td align="right" style="padding:6px 0;border-bottom:1px solid #eef1ef">${formatPrice(i.lineTotal, o.currency)}</td></tr>`)
    .join("");
  return `<table width="100%" style="font-size:14px;margin:8px 0 16px">${rows}<tr><td style="padding-top:8px"><strong>Ara toplam</strong></td><td align="right" style="padding-top:8px"><strong>${formatPrice(o.subtotal, o.currency)}</strong></td></tr>${o.discount ? `<tr><td>Promosyon (${esc(o.promoCode ?? "")})</td><td align="right">−${formatPrice(o.discount, o.currency)}</td></tr><tr><td><strong>Toplam</strong></td><td align="right"><strong>${formatPrice(o.total, o.currency)}</strong></td></tr>` : ""}<tr><td colspan="2" style="color:#5b6570;font-size:12px;padding-top:4px">${esc(o.shippingNote)}</td></tr></table>`;
}

export function orderReceivedCustomer(o: OrderRecord): MailMessage {
  const testNote = o.paymentMode === "test" ? p(`<strong style="color:#a15c00">TEST SİPARİŞİ:</strong> Bu sipariş test modunda oluşturuldu; ödeme alınmamıştır.`) : "";
  const body = p(`Merhaba ${esc(o.customer.name)},`) + p(`Siparişiniz alındı. Sipariş numaranız: <strong>${esc(o.number)}</strong>`) + testNote + itemsTable(o) + p("Sipariş durumunuzu sipariş numaranız ve e-posta adresinizle sitemizdeki “Sipariş takip” sayfasından izleyebilirsiniz.");
  return { kind: "order.customer", to: o.customer.email, subject: `Siparişiniz alındı · ${o.number}`, html: layout("Siparişiniz alındı", body), text: `Siparişiniz alındı: ${o.number}` };
}

export function orderNewCompany(o: OrderRecord, to: string, siteUrl: string): MailMessage {
  const link = `${siteUrl}/yonetim/siparisler/${o.id}`;
  const body = p(`Yeni sipariş: <strong>${esc(o.number)}</strong>${o.paymentMode === "test" ? " (TEST)" : ""}`) + p(`${esc(o.customer.name)} · ${esc(o.customer.email)} · ${esc(o.customer.phone)}`) + itemsTable(o) + p(`<a href="${link}">Yönetim panelinde aç</a>`);
  return { kind: "order.company", to, subject: `Yeni sipariş · ${o.number}`, html: layout("Yeni sipariş", body), text: `Yeni sipariş ${o.number}\nPanel: ${link}`, replyTo: o.customer.email };
}

export function orderStatusCustomer(o: OrderRecord, statusLabel: string): MailMessage {
  const body = p(`Merhaba ${esc(o.customer.name)},`) + p(`<strong>${esc(o.number)}</strong> numaralı siparişinizin durumu güncellendi: <strong>${esc(statusLabel)}</strong>`);
  return { kind: "order.status", to: o.customer.email, subject: `Sipariş durumu: ${statusLabel} · ${o.number}`, html: layout("Sipariş durumu güncellendi", body), text: `${o.number}: ${statusLabel}` };
}

export function contactCompany(topic: string, c: { name: string; email: string; phone?: string; company?: string; message?: string }, to: string): MailMessage {
  const body = p(`Konu: <strong>${esc(topic)}</strong>`) + p(`${esc(c.name)}${c.company ? ` · ${esc(c.company)}` : ""} · ${esc(c.email)}${c.phone ? ` · ${esc(c.phone)}` : ""}`) + p(esc(c.message ?? "").replace(/\n/g, "<br>"));
  return { kind: "contact.company", to, subject: `İletişim formu · ${topic}`, html: layout("Yeni iletişim mesajı", body), text: `${topic}\n${c.name} <${c.email}>\n${c.message ?? ""}`, replyTo: c.email };
}

/**
 * Proje durum güncellemesi — kısa ve yalnızca müşteriye açık aşama bilgisi içerir.
 * İç notlar, mühendislik raporu veya gereksiz kişisel veri eklenmez.
 */
export function projectStatusCustomer(p0: ProjectRecord, siteUrl: string): MailMessage {
  const st = publicProjectStage[p0.status];
  const body =
    p(`Merhaba ${esc(p0.contact.name)},`) +
    p(`<strong>${esc(p0.number)}</strong> numaralı proje talebinizin aşaması güncellendi: <strong>${esc(st.label)}</strong>`) +
    p(esc(st.text)) +
    p(`<span style="color:#5b6570;font-size:13px">Güncel durumu takip numaranızla <a href="${siteUrl}/proje-takip">proje takip</a> sayfasından görebilirsiniz.</span>`);
  return {
    kind: "project.status",
    to: p0.contact.email,
    subject: `Proje durumu: ${st.label} · ${p0.number}`,
    html: layout("Proje durumunuz güncellendi", body),
    text: `${p0.number}: ${st.label}\n${st.text}\nTakip: ${siteUrl}/proje-takip`,
  };
}
