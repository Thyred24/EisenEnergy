import { validateContact, str } from "../validation";
import { newId } from "../format";
import { contactCompany } from "../email/templates";
import { deliver, type ServiceDeps } from "./deps";
import type { ServiceResult } from "./orders";

export const contactTopics = ["Genel bilgi", "Ürün teklifi", "Proje görüşmesi", "Sipariş", "İş birliği"] as const;

export async function submitContact(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<{ id: string }>> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const { data, errors, ok } = validateContact(raw, { requireMessage: true });
  if (!ok) return { ok: false, status: 422, error: "Lütfen işaretli alanları kontrol edin.", fieldErrors: errors };
  const topic = (contactTopics as readonly string[]).includes(String(r.topic)) ? String(r.topic) : "Genel bilgi";
  const id = newId();
  await deps.store.insert("messages", {
    id, createdAt: new Date().toISOString(), topic, productSlug: str(r.productSlug, 120) || undefined, handled: false,
    contact: { name: data.name, company: data.company, email: data.email, phone: data.phone, message: data.message },
  });
  const recipients = topic === "Sipariş" ? deps.notify.orders : deps.notify.projects;
  for (const to of recipients) await deliver(deps, contactCompany(topic, data, to));
  return { ok: true, data: { id } };
}
