import "server-only";
import type { MailMessage } from "./templates";
import type { Mailer } from "../services/deps";

/**
 * Gmail API (Google Workspace) gönderici. OAuth2 yenileme anahtarı ile erişim
 * belirteci alır ve RFC 2822 mesajını users.messages.send ile gönderir.
 * Gerekli değişkenler: GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, GMAIL_SENDER
 */
export function gmailConfigured() {
  return Boolean(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN && process.env.GMAIL_SENDER);
}

let cached: { token: string; exp: number } | null = null;

async function accessToken() {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GMAIL_CLIENT_ID as string,
      client_secret: process.env.GMAIL_CLIENT_SECRET as string,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN as string,
      grant_type: "refresh_token",
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`OAuth ${res.status}`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const header = (s: string) => `=?UTF-8?B?${b64(s)}?=`;
const clean = (s: string) => s.replace(/[\r\n]/g, "");

function buildRaw(m: MailMessage) {
  const boundary = `ee_${Date.now().toString(36)}`;
  const lines = [
    `From: ${header("Eisen Energy")} <${clean(process.env.GMAIL_SENDER as string)}>`,
    `To: ${clean(m.to)}`,
    m.replyTo ? `Reply-To: ${clean(m.replyTo)}` : null,
    `Subject: ${header(m.subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(m.text),
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(m.html),
    `--${boundary}--`,
  ].filter((l) => l !== null);
  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

export const gmailMailer: Mailer = {
  get configured() { return gmailConfigured(); },
  get canDeliver() { return gmailConfigured(); },
  async send(m) {
    if (!gmailConfigured()) return { status: "not_configured" };
    try {
      const token = await accessToken();
      const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ raw: buildRaw(m) }),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return { status: "failed", error: `Gmail ${res.status}` };
      return { status: "sent" };
    } catch (e) {
      return { status: "failed", error: e instanceof Error ? e.message : "bilinmeyen hata" };
    }
  },
};
