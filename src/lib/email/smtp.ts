import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import type { Mailer, MailResult } from "../services/deps";
import type { MailMessage } from "./templates";

/**
 * Sunucu tarafı e-posta göndericisi. Kimlik bilgileri YALNIZCA ortam değişkenlerinden okunur;
 * kaynak koda, tarayıcıya veya loglara gitmez. İki gerçek teslim yolu desteklenir:
 *
 *  1) SMTP (nodemailer)  — SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, MAIL_FROM
 *  2) HTTP API (isteğe bağlı) — EMAIL_PROVIDER=resend, RESEND_API_KEY, MAIL_FROM
 *     Vercel gibi sunucusuz ortamlarda HTTP API, SMTP bağlantısından daha uygundur
 *     (bkz. docs/EPOSTA_KURULUM.md ve README kaynakları). Sağlayıcı seçilmeden kullanılmaz.
 *
 * Hiçbiri tanımlı değilse:
 *  - EMAIL_TEST_MODE=1 → ileti oluşturulur ama GÖNDERİLMEZ; DATA_DIR/outbox klasörüne
 *    (sahte posta kutusu) yazılır ve kayıtlara "test" olarak geçer. Yalnızca yerel deneme içindir.
 *  - aksi hâlde → hiçbir şey gönderilmez, kayıtlara "not_configured" olarak geçer ve arayüz
 *    e-posta gönderilmiş gibi DAVRANMAZ.
 */
export type EmailMode = "smtp" | "resend" | "test" | "off";

export function emailMode(): EmailMode {
  const from = process.env.MAIL_FROM;
  if (process.env.EMAIL_PROVIDER === "resend" && process.env.RESEND_API_KEY && from) return "resend";
  if (process.env.SMTP_HOST && from) return "smtp";
  if (process.env.EMAIL_TEST_MODE === "1") return "test";
  return "off";
}

let smtp: Transporter | null = null;
function smtpTransport() {
  if (!smtp) {
    const port = Number(process.env.SMTP_PORT || 587);
    smtp = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      // 587'de STARTTLS zorunlu tutulur; şifrelenmemiş bağlantıya düşülmez
      requireTLS: port === 587,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      // Şablonlar yalnızca metin içerir; dosya/URL eki okunmasına izin verilmez
      disableFileAccess: true,
      disableUrlAccess: true,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return smtp;
}

const testTransport = nodemailer.createTransport({ jsonTransport: true, disableFileAccess: true, disableUrlAccess: true });

const clean = (s: string) => s.replace(/[\r\n]/g, " ").trim();

/** Resend HTTP API (https://resend.com/docs/api-reference/emails/send-email) */
async function sendViaResend(m: MailMessage, from: string): Promise<MailResult> {
  const headers: Record<string, string> = { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" };
  // Aynı ileti yeniden denenirse sağlayıcı ikinci kez göndermez (24 saat)
  if (m.idempotencyKey) headers["Idempotency-Key"] = m.idempotencyKey.slice(0, 256);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12_000);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers,
      signal: ctrl.signal,
      body: JSON.stringify({ from, to: [clean(m.to)], subject: clean(m.subject), html: m.html, text: m.text, reply_to: m.replyTo ? clean(m.replyTo) : undefined }),
    });
    if (res.ok) return { status: "sent" };
    // Yanıt gövdesi loglanmaz (adres vb. içerebilir); yalnızca durum kodu
    console.error(`[email] HTTP API gönderimi başarısız (HTTP ${res.status})`);
    return { status: "failed", error: `API hatası (HTTP ${res.status})` };
  } catch (e) {
    console.error("[email] HTTP API isteği başarısız:", (e as Error).name);
    return { status: "failed", error: "API bağlantı hatası" };
  } finally {
    clearTimeout(timer);
  }
}

export const smtpMailer: Mailer = {
  get configured() { const m = emailMode(); return m === "smtp" || m === "resend"; },
  get canDeliver() { return emailMode() !== "off"; },
  async send(m) {
    const mode = emailMode();
    if (mode === "off") return { status: "not_configured" };
    const from = mode === "test" ? "Eisen Energy <test@localhost.invalid>" : clean(process.env.MAIL_FROM as string);
    if (mode === "resend") return sendViaResend(m, from);
    const message = { from, to: clean(m.to), replyTo: m.replyTo ? clean(m.replyTo) : undefined, subject: clean(m.subject), text: m.text, html: m.html };
    try {
      if (mode === "test") {
        const info = await testTransport.sendMail(message);
        const dir = path.resolve(process.cwd(), process.env.DATA_DIR || ".data", "outbox");
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(path.join(dir, `${Date.now()}-${m.kind}.json`), String(info.message), "utf8");
        return { status: "test" };
      }
      await smtpTransport().sendMail(message);
      return { status: "sent" };
    } catch (e) {
      // Sunucu günlüğüne yalnızca hata kodu/türü yazılır (ileti içeriği veya kimlik bilgisi değil)
      const code = (e as { code?: string; responseCode?: number }).code;
      const rc = (e as { responseCode?: number }).responseCode;
      console.error(`[email] SMTP gönderimi başarısız: ${code ?? (e as Error).name}${rc ? ` (${rc})` : ""}`);
      return { status: "failed", error: code ? `SMTP hatası (${code})` : "SMTP gönderim hatası" };
    }
  },
};
