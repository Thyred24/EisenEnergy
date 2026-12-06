import { validateContact, str } from "../validation";
import { newId } from "../format";
import { contactCompany } from "../email/templates";
import { deliver, msgs, type ServiceDeps } from "./deps";
import type { ServiceResult } from "./orders";
import { isContactTopic, type ContactTopic } from "../contactTopics";
import { contact as contactDict } from "@/i18n/dict/corporate";

/** Kayıt ve şirket bildirimi Türkçe konu adıyla yapılır (iç ekip dili) */
export const topicLabelTr = (k: ContactTopic) => contactDict.tr.topics[k];

export async function submitContact(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<{ id: string }>> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const t = msgs(deps);
  const { data, errors, ok } = validateContact(raw, { requireMessage: true }, t.forms);
  if (!ok) return { ok: false, status: 422, error: t.forms.checkFields, fieldErrors: errors };
  const key: ContactTopic = isContactTopic(r.topic) ? r.topic : "general";
  const topic = topicLabelTr(key);
  const id = newId();
  await deps.store.insert("messages", {
    id, createdAt: new Date().toISOString(), topic, productSlug: str(r.productSlug, 120) || undefined, handled: false,
    contact: { name: data.name, company: data.company, email: data.email, phone: data.phone, message: data.message },
  });
  const recipients = key === "order" ? deps.notify.orders : deps.notify.projects;
  for (const to of recipients) await deliver(deps, contactCompany(topic, data, to, deps.locale));
  return { ok: true, data: { id } };
}
