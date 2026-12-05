import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";
import type { Mailer } from "../services/deps";

/**
 * Sunucu tarafı SMTP göndericisi (nodemailer).
 * Kimlik bilgileri YALNIZCA ortam değişkenlerinden okunur; kaynak koda veya tarayıcıya gitmez.
 *
 *  SMTP_HOST, SMTP_PORT, SMTP_SECURE ("true" = 465/TLS), SMTP_USER, SMTP_PASS, MAIL_FROM
 *
 * SMTP tanımlı değilse:
 *  - EMAIL_TEST_MODE=1 → nodemailer JSON aktarımı: ileti oluşturulur ama GÖNDERİLMEZ,
 *    DATA_DIR/outbox klasörüne yazılır ve kayıtlara "test" olarak geçer (yerel deneme için).
 *  - aksi hâlde → hiçbir şey gönderilmez, kayıtlara "not_configured" olarak geçer.
 */
export type EmailMode = "smtp" | "test" | "off";

export function emailMode(): EmailMode {
  if (process.env.SMTP_HOST && process.env.MAIL_FROM) return "smtp";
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

export const smtpMailer: Mailer = {
  get configured() { return emailMode() === "smtp"; },
  async send(m) {
    const mode = emailMode();
    if (mode === "off") return { status: "not_configured" };
    const message = {
      from: mode === "smtp" ? clean(process.env.MAIL_FROM as string) : "Eisen Energy <test@localhost>",
      to: clean(m.to),
      replyTo: m.replyTo ? clean(m.replyTo) : undefined,
      subject: clean(m.subject),
      text: m.text,
      html: m.html,
    };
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
      // Ayrıntılı hata sunucu günlüğüne; panele kısa ve gizli bilgi içermeyen mesaj
      console.error("[email] gönderim başarısız:", e);
      const code = (e as { code?: string }).code;
      return { status: "failed", error: code ? `SMTP hatası (${code})` : "SMTP gönderim hatası" };
    }
  },
};
