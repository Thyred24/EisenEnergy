import { analyzeProject } from "../sizing/engine";
import { sanitizeProjectInput, str, validateContact } from "../validation";
import { datePart, newId, randomCode } from "../format";
import { projectNewCompany, projectReceivedCustomer, verificationCodeEmail } from "../email/templates";
import { generateTrackingCode, hashTrackingCode, normalizeTrackingCode } from "../tracking";
import { projectStatuses, type EmailVerificationRecord, type EmailVerificationStatus, type ProjectRecord, type ProjectStatus, type Store } from "../store/types";
import { deliver, msgs, type ServiceDeps } from "./deps";
import type { ServiceResult } from "./orders";
import { fmt, type Locale } from "@/i18n/config";
import { serverMessages } from "@/i18n/server-messages";
import { canSend, checkCode, CODE_TTL_MIN, generateCode, hashCode, hashEmail, MAX_ATTEMPTS, RESEND_COOLDOWN_S } from "./verification";

/** Müşteri tarafı analiz: şirket raporu ASLA döndürülmez */
export function analyzeForCustomer(raw: unknown, locale: Locale = "tr") {
  const input = sanitizeProjectInput(raw);
  const { issues, customer } = analyzeProject(input, new Date(), locale);
  return { input, issues, customer };
}

/**
 * İstemciye dönen doğrulama durumu. `trackingCode` YALNIZCA doğrulama tamamlandığında
 * (veya e-posta hiç yapılandırılmamışsa, talebi takip edebilmesi için) bir kez verilir.
 */
export interface SubmitProjectResponse {
  number: string;
  verification: {
    id: string | null;
    status: EmailVerificationStatus;
    /** "test": kod gerçek adrese GİTMEDİ, yerel test posta kutusuna yazıldı */
    delivery?: "sent" | "test";
    ttlMinutes: number;
    resendAfter: number;
    message?: string;
  };
  trackingCode?: string;
  duplicate?: boolean;
}

const SUBMISSION_RE = /^[a-zA-Z0-9-]{16,64}$/;

/** Yeni kod üretip e-postayla gönderir; kaydı ve projenin doğrulama durumunu günceller */
async function sendCode(deps: ServiceDeps, project: ProjectRecord, existing: EmailVerificationRecord | null): Promise<{ record: EmailVerificationRecord; status: EmailVerificationStatus; delivery?: "sent" | "test" }> {
  const secret = deps.verificationSecret as string;
  const now = new Date();
  const id = existing?.id ?? newId();
  const code = generateCode();
  const record: EmailVerificationRecord = {
    id,
    projectId: project.id,
    emailHash: existing?.emailHash ?? (await hashEmail(secret, project.contact.email)),
    codeHash: await hashCode(secret, id, code),
    createdAt: existing?.createdAt ?? now.toISOString(),
    expiresAt: new Date(now.getTime() + CODE_TTL_MIN * 60_000).toISOString(),
    attempts: 0,
    sends: (existing?.sends ?? 0) + 1,
    sentAt: [...(existing?.sentAt ?? []), now.toISOString()].slice(-10),
    lastStatus: "failed",
  };
  // Önce kayıt (eski kod geçersizleşir), sonra gönderim: gönderim çökse bile tutarlı kalır
  if (existing) await deps.store.update("verifications", (v) => v.id === id, () => record);
  else await deps.store.insert("verifications", record);

  const r = await deliver(deps, verificationCodeEmail(project, code, CODE_TTL_MIN, id, record.sends));
  record.lastStatus = r.status;
  await deps.store.update("verifications", (v) => v.id === id, (v) => ({ ...v, lastStatus: r.status }));
  const status: EmailVerificationStatus = r.status === "sent" || r.status === "test" ? "pending" : r.status === "not_configured" ? "not_configured" : "send_failed";
  const delivery = r.status === "sent" ? "sent" : r.status === "test" ? "test" : undefined;
  await deps.store.update("projects", (p) => p.id === project.id, (p) => ({
    ...p,
    emailVerification: { ...p.emailVerification, status, delivery, lastSentAt: now.toISOString() },
    history: [...p.history, { at: now.toISOString(), by: "Sistem", action: status === "pending" ? `Doğrulama kodu gönderildi${delivery === "test" ? " (test posta kutusu)" : ""}` : "Doğrulama kodu gönderilemedi", code: "verification.sent" }],
  }));
  return { record, status, delivery };
}

function verificationMessage(deps: ServiceDeps, status: EmailVerificationStatus) {
  const t = msgs(deps).api;
  return status === "send_failed" ? t.verifySendFailed : status === "not_configured" ? t.verifyNotConfigured : undefined;
}

/** Takip numarası üretir, projeye özetini yazar ve onay + şirket bildirimlerini gönderir */
async function finalizeProject(deps: ServiceDeps, projectId: string, verified: boolean): Promise<{ project: ProjectRecord; trackingCode: string } | null> {
  const trackingCode = generateTrackingCode();
  const trackingHash = await hashTrackingCode(trackingCode);
  const now = new Date().toISOString();
  const project = await deps.store.update("projects", (p) => p.id === projectId, (p) => ({
    ...p,
    trackingHash,
    updatedAt: now,
    emailVerification: verified ? { ...p.emailVerification, status: "verified" as const, verifiedAt: now } : p.emailVerification,
    history: [...p.history, { at: now, by: "Sistem", action: verified ? "E-posta adresi doğrulandı; takip numarası oluşturuldu" : "Takip numarası oluşturuldu (e-posta doğrulanamadı)", code: verified ? "verification.verified" : "tracking.issued" }],
  }));
  if (!project) return null;
  // Müşteriye takip numaralı onay YALNIZCA doğrulanmış adrese gönderilir
  if (verified) await deliver(deps, projectReceivedCustomer(project, trackingCode, deps.siteUrl));
  for (const to of deps.notify.projects) await deliver(deps, projectNewCompany(project, to, deps.siteUrl));
  return { project, trackingCode };
}

/**
 * Proje talebi gönderimi.
 *  1) Aynı `submissionId` ile ikinci istek yeni kayıt OLUŞTURMAZ (çift tıklama, yeniden deneme).
 *  2) Talep, e-posta gönderiminden ÖNCE kaydedilir; gönderim başarısız olsa da veri kaybolmaz.
 *  3) E-posta teslim yolu varsa doğrulama kodu gönderilir; takip numarası doğrulamadan sonra verilir.
 *  4) E-posta hiç yapılandırılmamışsa doğrulama yapılamaz: talep "doğrulanamadı" olarak işaretlenir
 *     ve ziyaretçi talebini izleyebilsin diye takip numarası ekranda bir kez gösterilir.
 */
export async function submitProject(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<SubmitProjectResponse>> {
  const t = msgs(deps);
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const { data: contact, errors, ok } = validateContact(r.contact, { requirePhone: false }, t.forms);
  if (!ok) return { ok: false, status: 422, error: t.api.contactCheck, fieldErrors: errors };
  const input = sanitizeProjectInput(r.input);
  if (!input.description && !input.useCase) return { ok: false, status: 400, error: t.api.projectMissing };
  const submissionId = typeof r.submissionId === "string" && SUBMISSION_RE.test(r.submissionId) ? r.submissionId : undefined;

  // Mükerrer gönderim: mevcut talebin durumunu döndür
  if (submissionId) {
    const existing = (await deps.store.all("projects")).find((p) => p.submissionId === submissionId);
    if (existing) {
      const v = (await deps.store.all("verifications")).find((x) => x.projectId === existing.id && !x.consumedAt);
      const status = existing.emailVerification?.status ?? "not_configured";
      return { ok: true, data: { number: existing.number, duplicate: true, verification: { id: v?.id ?? null, status, delivery: existing.emailVerification?.delivery, ttlMinutes: CODE_TTL_MIN, resendAfter: 0, message: verificationMessage(deps, status) } } };
    }
  }

  // Raporlar sunucuda girdilerden yeniden üretilir; istemciden gelen rapor kabul edilmez.
  // Müşteri raporu ziyaretçinin dilinde, şirket raporu Türkçe üretilir.
  const { customer, company } = analyzeProject(input, new Date(), deps.locale);
  const now = new Date().toISOString();
  const interpretMode = r.interpretMode === "ai" ? "ai" : r.interpretMode === "rules" ? "rules" : "manual";
  const canVerify = deps.mailer.canDeliver && Boolean(deps.verificationSecret);
  const record: ProjectRecord = {
    id: newId(),
    number: `EE-P-${datePart()}-${randomCode(5)}`,
    createdAt: now,
    updatedAt: now,
    status: "new",
    locale: deps.locale,
    submissionId,
    contact: { name: contact.name, company: contact.company, email: contact.email, phone: contact.phone, city: contact.city, message: contact.message },
    input,
    customerReport: customer,
    companyReport: company,
    interpretMode,
    emailVerification: { status: canVerify ? "pending" : "not_configured" },
    statusLog: [{ at: now, status: "new" }],
    notes: [],
    history: [{ at: now, by: "Sistem", action: "Proje talebi oluşturuldu", code: "project.created" }],
  };
  await deps.store.insert("projects", record);

  if (!canVerify) {
    if (!deps.verificationSecret && deps.mailer.canDeliver) console.error("[verification] VERIFICATION_SECRET (veya SESSION_SECRET) tanımlı değil; doğrulama kodu gönderilemiyor.");
    const done = await finalizeProject(deps, record.id, false);
    return { ok: true, data: { number: record.number, trackingCode: done?.trackingCode, verification: { id: null, status: "not_configured", ttlMinutes: CODE_TTL_MIN, resendAfter: 0, message: t.api.verifyNotConfigured } } };
  }

  const emailHash = await hashEmail(deps.verificationSecret as string, contact.email);
  const allowed = await canSend(deps, null, emailHash);
  if (!allowed.ok) {
    // Talep kaydedildi; kod gönderilmedi. Kullanıcı daha sonra yeniden kod isteyebilir.
    const v: EmailVerificationRecord = { id: newId(), projectId: record.id, emailHash, codeHash: "", createdAt: now, expiresAt: now, attempts: MAX_ATTEMPTS, sends: 0, sentAt: [], lastStatus: "failed" };
    await deps.store.insert("verifications", v);
    await deps.store.update("projects", (p) => p.id === record.id, (p) => ({ ...p, emailVerification: { status: "send_failed" } }));
    return { ok: true, data: { number: record.number, verification: { id: v.id, status: "send_failed", ttlMinutes: CODE_TTL_MIN, resendAfter: RESEND_COOLDOWN_S, message: t.api.verifyEmailLimit } } };
  }
  const sent = await sendCode(deps, record, null);
  return {
    ok: true,
    data: { number: record.number, verification: { id: sent.record.id, status: sent.status, delivery: sent.delivery, ttlMinutes: CODE_TTL_MIN, resendAfter: RESEND_COOLDOWN_S, message: verificationMessage(deps, sent.status) } },
  };
}

/** Doğrulama kodunu kontrol eder; başarılıysa takip numarası üretilir ve onay e-postası gider */
export async function confirmVerification(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<{ number: string; trackingCode: string }>> {
  const t = msgs(deps).api;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = str(r.verificationId, 64);
  if (!deps.verificationSecret) return { ok: false, status: 503, error: t.verifyNotConfigured };
  const res = await checkCode(deps, deps.verificationSecret, id, r.code);
  if (!res.ok) {
    const map = { not_found: [404, t.verifyNotFound], already: [409, t.verifyAlready], expired: [410, t.verifyExpired], locked: [429, t.verifyLocked], format: [422, t.verifyInvalidFormat] } as const;
    if (res.reason === "wrong") return { ok: false, status: 422, error: fmt(t.verifyWrong, { n: res.remaining }), fieldErrors: { code: fmt(t.verifyWrong, { n: res.remaining }) } };
    const [status, error] = map[res.reason];
    return { ok: false, status, error, fieldErrors: res.reason === "format" ? { code: error } : undefined };
  }
  const v = (await deps.store.all("verifications")).find((x) => x.id === id);
  const done = v ? await finalizeProject(deps, v.projectId, true) : null;
  if (!done) return { ok: false, status: 404, error: t.verifyNotFound };
  return { ok: true, data: { number: done.project.number, trackingCode: done.trackingCode } };
}

/** Yeni kod gönderimi: bekleme süresi, talep ve adres başına sınırlar uygulanır */
export async function resendVerification(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<SubmitProjectResponse["verification"] & { retryAfter?: number }>> {
  const t = msgs(deps).api;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const id = str(r.verificationId, 64);
  if (!deps.verificationSecret || !deps.mailer.canDeliver) return { ok: false, status: 503, error: t.verifyNotConfigured };
  const v = (await deps.store.all("verifications")).find((x) => x.id === id);
  if (!v) return { ok: false, status: 404, error: t.verifyNotFound };
  if (v.consumedAt) return { ok: false, status: 409, error: t.verifyAlready };
  const project = (await deps.store.all("projects")).find((p) => p.id === v.projectId);
  if (!project) return { ok: false, status: 404, error: t.verifyNotFound };
  const allowed = await canSend(deps, v, v.emailHash);
  if (!allowed.ok) {
    if (allowed.reason === "cooldown") return { ok: false, status: 429, error: fmt(t.verifyCooldown, { s: allowed.retryAfter }) };
    return { ok: false, status: 429, error: allowed.reason === "send_limit" ? t.verifySendLimit : t.verifyEmailLimit };
  }
  const sent = await sendCode(deps, project, v);
  if (sent.status !== "pending") return { ok: false, status: 502, error: verificationMessage(deps, sent.status) ?? t.verifySendFailed };
  return { ok: true, data: { id: v.id, status: sent.status, delivery: sent.delivery, ttlMinutes: CODE_TTL_MIN, resendAfter: RESEND_COOLDOWN_S } };
}

export interface PublicProjectStatus {
  status: ProjectStatus;
  step: number;
  createdAt: string;
  updatedAt: string;
  timeline: { at: string; status: ProjectStatus }[];
}

/** Müşteri aşaması (0–4) — her iç durum tam olarak bir aşamaya eşlenir */
export const publicStep: Record<ProjectStatus, number> = { new: 0, reviewing: 1, awaiting_info: 1, preparing_quote: 2, quote_sent: 3, accepted: 4, closed: 4 };

/** Herkese açık yanıt için tek ve aynı hata: kaydın var olup olmadığını açığa çıkarmaz */
export const TRACK_NOT_FOUND = serverMessages("tr").api.trackNotFound;

/**
 * Takip numarasıyla yalnızca aşama bilgisi döner (dil bağımsız durum anahtarları; metni
 * istemci kendi dilinde gösterir). İletişim bilgileri, notlar, mühendislik raporu veya
 * müşteri özeti bu yanıtta YER ALMAZ.
 */
export async function trackProject(store: Store, rawCode: unknown, locale: Locale = "tr"): Promise<{ ok: true; data: PublicProjectStatus } | { ok: false; status: number; error: string }> {
  const code = normalizeTrackingCode(rawCode);
  // Geçersiz biçimde de özet hesaplanır: yanıt süresi kaydın varlığına dair ipucu vermesin
  const hash = await hashTrackingCode(code ?? "invalid");
  const p = code ? (await store.all("projects")).find((x) => x.trackingHash === hash) : undefined;
  if (!p) return { ok: false, status: 404, error: serverMessages(locale).api.trackNotFound };
  const log = p.statusLog?.length ? p.statusLog : [{ at: p.createdAt, status: p.status }];
  const timeline: { at: string; status: ProjectStatus }[] = [];
  const stLabel = serverMessages("tr").status.publicStage;
  for (const e of log) {
    const prev = timeline[timeline.length - 1];
    if (!prev || stLabel[prev.status].label !== stLabel[e.status].label) timeline.push({ at: e.at, status: e.status });
  }
  return { ok: true, data: { status: p.status, step: publicStep[p.status], createdAt: p.createdAt, updatedAt: log[log.length - 1].at, timeline } };
}

export { projectStatuses };
