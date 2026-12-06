/**
 * Proje talebindeki e-posta adresinin doğrulanması.
 *
 * Bu bir MÜŞTERİ HESABI veya GİRİŞ sistemi değildir: kod yalnızca formdaki adresin
 * sahibine ulaşılabildiğini kanıtlar. Oturum, çerez veya profil oluşturulmaz.
 *
 * Güvenlik kuralları
 *  - Kod: 6 haneli, Web Crypto ile güvenli rastgele (eşit dağılımlı) üretilir.
 *  - Saklama: kodun kendisi DEĞİL, sunucu sırrıyla HMAC-SHA256 özeti saklanır
 *    (6 haneli bir kodun düz SHA özeti 1 milyon denemeyle kırılabilir; sır olmadan kırılamaz).
 *  - Süre: CODE_TTL_MIN dakika; tek kullanımlık (doğrulanınca consumedAt yazılır).
 *  - Deneme: kod başına MAX_ATTEMPTS yanlış deneme; sonra yeni kod gerekir.
 *  - Yeniden gönderim: RESEND_COOLDOWN_S saniye bekleme, talep başına MAX_SENDS gönderim,
 *    aynı adrese saatte MAX_SENDS_PER_EMAIL_HOUR gönderim (kalıcı depoda sayılır).
 *  - Karşılaştırma sabit zamanlıdır; kod hiçbir yanıtta, logda veya e-posta kaydında yer almaz.
 *
 * Kaynaklar (README → "E-posta doğrulama" bölümü): OWASP/Duende OTP önerileri (kısa süre,
 * deneme sınırı, gönderimler arası bekleme), MDN autocomplete="one-time-code".
 */
import type { EmailVerificationRecord } from "../store/types";
import type { ServiceDeps } from "./deps";

export const CODE_LENGTH = 6;
export const CODE_TTL_MIN = 10;
export const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_S = 60;
export const MAX_SENDS = 5;
export const MAX_SENDS_PER_EMAIL_HOUR = 6;

const enc = new TextEncoder();
const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

/** Eşit dağılımlı 6 haneli kod (modulo sapması olmadan, reddetme örneklemesiyle) */
export function generateCode(): string {
  const max = 10 ** CODE_LENGTH;
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    globalThis.crypto.getRandomValues(buf);
    if (buf[0] < limit) return String(buf[0] % max).padStart(CODE_LENGTH, "0");
  }
}

async function hmac(secret: string, purpose: string, value: string) {
  const key = await globalThis.crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(`${purpose}:${value}`)));
}

export const hashCode = (secret: string, verificationId: string, code: string) => hmac(secret, `code:${verificationId}`, code);
export const hashEmail = (secret: string, email: string) => hmac(secret, "email", email.trim().toLowerCase());

/** Sabit zamanlı karşılaştırma (aynı uzunlukta hex dizgeler) */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function normalizeCode(raw: unknown): string | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const c = String(raw).replace(/\s|-/g, "");
  return new RegExp(`^\\d{${CODE_LENGTH}}$`).test(c) ? c : null;
}

export type SendCheck = { ok: true } | { ok: false; reason: "cooldown"; retryAfter: number } | { ok: false; reason: "send_limit" | "email_limit" };

/** Yeni kod gönderilebilir mi? (bekleme süresi, talep başına ve adres başına sınır) */
export async function canSend(deps: Pick<ServiceDeps, "store">, rec: Pick<EmailVerificationRecord, "id" | "sends" | "sentAt" | "emailHash"> | null, emailHash: string, now = Date.now()): Promise<SendCheck> {
  if (rec) {
    const last = rec.sentAt.length ? Date.parse(rec.sentAt[rec.sentAt.length - 1]) : 0;
    const wait = Math.ceil((last + RESEND_COOLDOWN_S * 1000 - now) / 1000);
    if (wait > 0) return { ok: false, reason: "cooldown", retryAfter: wait };
    if (rec.sends >= MAX_SENDS) return { ok: false, reason: "send_limit" };
  }
  const hourAgo = now - 3600_000;
  const recent = (await deps.store.all("verifications"))
    .filter((v) => v.emailHash === emailHash)
    .reduce((n, v) => n + v.sentAt.filter((t) => Date.parse(t) > hourAgo).length, 0);
  if (recent >= MAX_SENDS_PER_EMAIL_HOUR) return { ok: false, reason: "email_limit" };
  return { ok: true };
}

export type CheckResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "already" | "expired" | "locked" | "format" }
  | { ok: false; reason: "wrong"; remaining: number };

/** Kodu doğrular; yanlış denemeyi kalıcı olarak sayar. Başarılıysa kaydı tüketir. */
export async function checkCode(deps: Pick<ServiceDeps, "store">, secret: string, verificationId: string, rawCode: unknown, now = new Date()): Promise<CheckResult> {
  const code = normalizeCode(rawCode);
  const rec = (await deps.store.all("verifications")).find((v) => v.id === verificationId);
  if (!rec) return { ok: false, reason: "not_found" };
  if (rec.consumedAt) return { ok: false, reason: "already" };
  if (!code) return { ok: false, reason: "format" };
  if (rec.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "locked" };
  if (now.getTime() > Date.parse(rec.expiresAt)) return { ok: false, reason: "expired" };
  const match = safeEqual(await hashCode(secret, rec.id, code), rec.codeHash);
  if (!match) {
    const updated = await deps.store.update("verifications", (v) => v.id === rec.id, (v) => ({ ...v, attempts: v.attempts + 1 }));
    const remaining = Math.max(0, MAX_ATTEMPTS - (updated?.attempts ?? rec.attempts + 1));
    return remaining === 0 ? { ok: false, reason: "locked" } : { ok: false, reason: "wrong", remaining };
  }
  // Tek kullanımlık: özet silinir, tüketildi olarak işaretlenir
  await deps.store.update("verifications", (v) => v.id === rec.id, (v) => ({ ...v, consumedAt: now.toISOString(), codeHash: "" }));
  return { ok: true };
}
