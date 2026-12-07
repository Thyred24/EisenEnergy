/**
 * Sipariş öncesi e-posta doğrulaması (müşteri hesabı DEĞİLDİR).
 *
 * Akış: ödeme formu doldurulur → "Siparişi tamamla" → adrese 6 haneli kod gider →
 * kod doğrulanır → sipariş aynı doğrulama kimliğiyle oluşturulur. Sipariş kaydı ve
 * "siparişiniz alındı" e-postası YALNIZCA doğrulanmış adres için oluşur.
 * Kod saklama, süre, deneme ve gönderim sınırları proje doğrulamasıyla aynıdır (verification.ts).
 */
import type { EmailVerificationRecord } from "../store/types";
import { newId } from "../format";
import { isEmail, str } from "../validation";
import { orderVerificationEmail } from "../email/templates";
import { deliver, msgs, type ServiceDeps } from "./deps";
import type { ServiceResult } from "./orders";
import { fmt } from "@/i18n/config";
import { canSend, checkCode, CODE_TTL_MIN, generateCode, hashCode, hashEmail, RESEND_COOLDOWN_S } from "./verification";

/** Doğrulanmış kodun siparişte kullanılabileceği süre */
export const ORDER_VERIFIED_WINDOW_MIN = 30;

export interface OrderVerificationResponse {
  id: string | null;
  status: "pending" | "send_failed" | "not_configured";
  delivery?: "sent" | "test";
  ttlMinutes: number;
  resendAfter: number;
  message?: string;
}

/** Siparişte e-posta doğrulaması zorunlu mu? (teslim yolu ve sır varsa evet) */
export const orderVerificationEnabled = (deps: Pick<ServiceDeps, "mailer" | "verificationSecret">) => deps.mailer.canDeliver && Boolean(deps.verificationSecret);

/** Kod gönderir (ilk kez veya yeniden). Aynı adres için önceki kayıt varsa onu yeniler. */
export async function startOrderVerification(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<OrderVerificationResponse>> {
  const t = msgs(deps);
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const email = str(r.email, 160).toLowerCase();
  const name = str(r.name, 120);
  if (!isEmail(email)) return { ok: false, status: 422, error: t.forms.email, fieldErrors: { "customer.email": t.forms.email } };
  if (!orderVerificationEnabled(deps)) return { ok: true, data: { id: null, status: "not_configured", ttlMinutes: CODE_TTL_MIN, resendAfter: 0, message: t.api.verifyNotConfigured } };
  const secret = deps.verificationSecret as string;
  const emailHash = await hashEmail(secret, email);
  const prevId = str(r.verificationId, 64);
  const prev = prevId ? (await deps.store.all("verifications")).find((v) => v.id === prevId && v.purpose === "order" && v.emailHash === emailHash && !v.consumedAt) ?? null : null;

  const allowed = await canSend(deps, prev, emailHash);
  if (!allowed.ok) {
    if (allowed.reason === "cooldown") return { ok: false, status: 429, error: fmt(t.api.verifyCooldown, { s: allowed.retryAfter }) };
    return { ok: false, status: 429, error: allowed.reason === "send_limit" ? t.api.verifySendLimit : t.api.verifyEmailLimit };
  }

  const now = new Date();
  const id = prev?.id ?? newId();
  const code = generateCode();
  const record: EmailVerificationRecord = {
    id, purpose: "order", projectId: "", emailHash,
    codeHash: await hashCode(secret, id, code),
    createdAt: prev?.createdAt ?? now.toISOString(),
    expiresAt: new Date(now.getTime() + CODE_TTL_MIN * 60_000).toISOString(),
    attempts: 0,
    sends: (prev?.sends ?? 0) + 1,
    sentAt: [...(prev?.sentAt ?? []), now.toISOString()].slice(-10),
    lastStatus: "failed",
  };
  if (prev) await deps.store.update("verifications", (v) => v.id === id, () => record);
  else await deps.store.insert("verifications", record);

  const res = await deliver(deps, orderVerificationEmail({ email, name, locale: deps.locale }, code, CODE_TTL_MIN, id, record.sends));
  await deps.store.update("verifications", (v) => v.id === id, (v) => ({ ...v, lastStatus: res.status }));
  if (res.status === "sent" || res.status === "test") {
    return { ok: true, data: { id, status: "pending", delivery: res.status === "sent" ? "sent" : "test", ttlMinutes: CODE_TTL_MIN, resendAfter: RESEND_COOLDOWN_S } };
  }
  return { ok: true, data: { id, status: res.status === "not_configured" ? "not_configured" : "send_failed", ttlMinutes: CODE_TTL_MIN, resendAfter: RESEND_COOLDOWN_S, message: res.status === "not_configured" ? t.api.verifyNotConfigured : t.api.verifySendFailed } };
}

/** Kodu doğrular (sipariş henüz oluşturulmaz; istemci ardından siparişi gönderir) */
export async function confirmOrderVerification(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<{ verified: true }>> {
  const t = msgs(deps).api;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = str(r.verificationId, 64);
  if (!deps.verificationSecret) return { ok: false, status: 503, error: t.verifyNotConfigured };
  const rec = (await deps.store.all("verifications")).find((v) => v.id === id && v.purpose === "order");
  if (!rec) return { ok: false, status: 404, error: t.verifyNotFound };
  const res = await checkCode(deps, deps.verificationSecret, id, r.code);
  if (res.ok) return { ok: true, data: { verified: true } };
  if (res.reason === "wrong") return { ok: false, status: 422, error: fmt(t.verifyWrong, { n: res.remaining }), fieldErrors: { code: fmt(t.verifyWrong, { n: res.remaining }) } };
  const map = { not_found: [404, t.verifyNotFound], already: [409, t.verifyAlready], expired: [410, t.verifyExpired], locked: [429, t.verifyLocked], format: [422, t.verifyInvalidFormat] } as const;
  const [status, error] = map[res.reason];
  return { ok: false, status, error };
}

/**
 * Sipariş oluştururken çağrılır: doğrulama bu adrese ait, doğrulanmış, süresi geçmemiş ve
 * daha önce kullanılmamış olmalı. Geçerliyse kaydı döndürür (kullanım siparişten sonra işaretlenir).
 */
export async function checkOrderVerification(deps: ServiceDeps, verificationId: unknown, email: string): Promise<{ ok: true; record: EmailVerificationRecord } | { ok: false; status: number; error: string }> {
  const t = msgs(deps).api;
  const id = str(verificationId, 64);
  if (!id) return { ok: false, status: 403, error: t.orderVerifyRequired };
  const rec = (await deps.store.all("verifications")).find((v) => v.id === id && v.purpose === "order");
  const emailHash = await hashEmail(deps.verificationSecret as string, email);
  if (!rec || !rec.consumedAt || rec.usedAt) return { ok: false, status: 403, error: t.orderVerifyRequired };
  const fresh = Date.now() - Date.parse(rec.consumedAt) < ORDER_VERIFIED_WINDOW_MIN * 60_000;
  if (rec.emailHash !== emailHash || !fresh) return { ok: false, status: 403, error: t.orderVerifyStale };
  return { ok: true, record: rec };
}
