import { analyzeProject } from "../sizing/engine";
import { sanitizeProjectInput, validateContact } from "../validation";
import { datePart, newId, randomCode } from "../format";
import { projectNewCompany, projectReceivedCustomer } from "../email/templates";
import { generateTrackingCode, hashTrackingCode, normalizeTrackingCode } from "../tracking";
import { publicProjectStage, publicProjectSteps, type ProjectRecord, type Store } from "../store/types";
import { deliver, type ServiceDeps } from "./deps";
import type { ServiceResult } from "./orders";

/** Müşteri tarafı analiz: şirket raporu ASLA döndürülmez */
export function analyzeForCustomer(raw: unknown) {
  const input = sanitizeProjectInput(raw);
  const { issues, customer } = analyzeProject(input);
  return { input, issues, customer };
}

export async function submitProject(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<{ number: string; trackingCode: string }>> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const { data: contact, errors, ok } = validateContact(r.contact, { requirePhone: false });
  if (!ok) return { ok: false, status: 422, error: "Lütfen iletişim bilgilerinizi kontrol edin.", fieldErrors: errors };
  const input = sanitizeProjectInput(r.input);
  if (!input.description && !input.useCase) return { ok: false, status: 400, error: "Proje bilgisi eksik." };

  // Raporlar sunucuda girdilerden yeniden üretilir; istemciden gelen rapor kabul edilmez
  const { customer, company } = analyzeProject(input);
  const now = new Date().toISOString();
  const interpretMode = r.interpretMode === "ai" ? "ai" : r.interpretMode === "rules" ? "rules" : "manual";
  const trackingCode = generateTrackingCode();
  const record: ProjectRecord = {
    id: newId(),
    number: `EE-P-${datePart()}-${randomCode(5)}`,
    createdAt: now,
    updatedAt: now,
    status: "new",
    contact: { name: contact.name, company: contact.company, email: contact.email, phone: contact.phone, city: contact.city, message: contact.message },
    input,
    customerReport: customer,
    companyReport: company,
    interpretMode,
    trackingHash: await hashTrackingCode(trackingCode),
    statusLog: [{ at: now, status: "new" }],
    notes: [],
    history: [{ at: now, by: "Sistem", action: "Proje talebi oluşturuldu" }],
  };
  await deps.store.insert("projects", record);
  await deliver(deps, projectReceivedCustomer(record, trackingCode, deps.siteUrl));
  for (const to of deps.notify.projects) await deliver(deps, projectNewCompany(record, to, deps.siteUrl));
  return { ok: true, data: { number: record.number, trackingCode } };
}

export interface PublicProjectStatus {
  stage: string;
  stageText: string;
  step: number;
  steps: readonly string[];
  createdAt: string;
  updatedAt: string;
  timeline: { at: string; label: string }[];
}

/** Herkese açık yanıt için tek ve aynı hata: kaydın var olup olmadığını açığa çıkarmaz */
export const TRACK_NOT_FOUND = "Bu takip numarasıyla eşleşen bir proje bulunamadı. Numarayı kontrol edip tekrar deneyin.";

/**
 * Takip numarasıyla yalnızca aşama bilgisi döner. İletişim bilgileri, notlar,
 * mühendislik raporu veya müşteri özeti bu yanıtta YER ALMAZ.
 */
export async function trackProject(store: Store, rawCode: unknown): Promise<{ ok: true; data: PublicProjectStatus } | { ok: false; status: number; error: string }> {
  const code = normalizeTrackingCode(rawCode);
  // Geçersiz biçimde de özet hesaplanır: yanıt süresi kaydın varlığına dair ipucu vermesin
  const hash = await hashTrackingCode(code ?? "invalid");
  const p = code ? (await store.all("projects")).find((x) => x.trackingHash === hash) : undefined;
  if (!p) return { ok: false, status: 404, error: TRACK_NOT_FOUND };
  const log = p.statusLog?.length ? p.statusLog : [{ at: p.createdAt, status: p.status }];
  const timeline: { at: string; label: string }[] = [];
  for (const e of log) {
    const label = publicProjectStage[e.status].label;
    if (timeline[timeline.length - 1]?.label !== label) timeline.push({ at: e.at, label });
  }
  const st = publicProjectStage[p.status];
  return {
    ok: true,
    data: { stage: st.label, stageText: st.text, step: st.step, steps: publicProjectSteps, createdAt: p.createdAt, updatedAt: log[log.length - 1].at, timeline },
  };
}
