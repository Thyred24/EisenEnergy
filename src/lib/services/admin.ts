import { orderStatuses, paymentStatuses, projectStatuses, type OrderRecord, type ProjectRecord, type Store } from "../store/types";
import type { StockStatus } from "@/content/products";
import { getProductById } from "@/content/products";
import { newId } from "../format";
import { str, numOrNull } from "../validation";
import { orderStatusCustomer, projectStatusCustomer } from "../email/templates";
import { deliver, type MailResult, type ServiceDeps } from "./deps";
import { engineText } from "../sizing/text";

/** Yönetici güncellemesinin sonucu: kayıt + (yalnızca durum değiştiyse) müşteri e-postası sonucu */
export interface AdminUpdateResult<T> {
  record: T;
  statusChanged: boolean;
  email: (MailResult & { to: string }) | null;
  /**
   * Durum değişti ama e-posta bilinçli olarak gönderilmedi:
   * unverified → adres doğrulanmamış · not_notified → bu durum için müşteriye e-posta kuralı yok
   */
  emailSkipped?: "unverified" | "not_notified";
}

/**
 * Müşteriye durum e-postası giden geçişler (iş kuralı).
 * Proje: yalnızca inceleme, teklif gönderildi, kabul ve kapanış. "Ek bilgi bekleniyor" ve
 * "teklif hazırlanıyor" iç aşamalardır; ilk talep e-postası doğrulamadan sonra ayrıca gider.
 * Sipariş: "sipariş alındı" e-postası sipariş anında gider; panelden yalnızca sonraki aşamalar.
 */
export const PROJECT_NOTIFY_STATUSES: ReadonlySet<ProjectRecord["status"]> = new Set(["reviewing", "quote_sent", "accepted", "closed"]);
export const ORDER_NOTIFY_STATUSES: ReadonlySet<OrderRecord["status"]> = new Set(["preparing", "shipped", "delivered", "cancelled"]);

const maskTo = (email: string) => { const [u, d] = email.split("@"); return d ? `${u.slice(0, 2)}•••@${d}` : "•••"; };

export interface AdminActor { email: string; name: string; role: "admin" | "engineer" | "sales" }

export async function audit(store: Store, actor: AdminActor | string, action: string, target?: string) {
  await store.insert("audit", { id: newId(), at: new Date().toISOString(), actor: typeof actor === "string" ? actor : actor.email, action, target });
}

export async function updateProject(deps: ServiceDeps, actor: AdminActor, id: string, raw: unknown): Promise<AdminUpdateResult<ProjectRecord> | null> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  const status = projectStatuses.find((s) => s.value === r.status)?.value;
  const assignee = typeof r.assignee === "string" ? str(r.assignee, 120) : undefined;
  const note = str(r.note, 4000);
  let statusChanged = false;
  const updated = await deps.store.update("projects", (p) => p.id === id, (p): ProjectRecord => {
    const history = [...p.history];
    let statusLog = p.statusLog ?? [{ at: p.createdAt, status: p.status }];
    if (status && status !== p.status) {
      statusChanged = true;
      statusLog = [...statusLog, { at: now, status }];
      history.push({ at: now, by: actor.name, action: `Durum: ${projectStatuses.find((s) => s.value === status)?.label}`, code: "project.status", value: status });
    }
    if (assignee !== undefined && assignee !== (p.assignee ?? "")) history.push({ at: now, by: actor.name, action: `Sorumlu: ${assignee || "—"}` });
    const notes = note ? [...p.notes, { id: newId(), at: now, author: actor.name, text: note }] : p.notes;
    if (note) history.push({ at: now, by: actor.name, action: "Şirket içi not eklendi" });
    return { ...p, status: status ?? p.status, assignee: assignee ?? p.assignee, notes, history, statusLog, updatedAt: now };
  });
  if (!updated) return null;
  await audit(deps.store, actor, "project.update", updated.number);
  // Yalnızca durum GERÇEKTEN değiştiyse müşteriye kısa güncelleme; not/sorumlu değişikliği e-posta göndermez.
  // Durum e-postası yalnızca DOĞRULANMIŞ adrese gider (doğrulama öncesi oluşturulmuş eski kayıtlar hariç).
  let email: AdminUpdateResult<ProjectRecord>["email"] = null;
  let emailSkipped: AdminUpdateResult<ProjectRecord>["emailSkipped"];
  if (statusChanged) {
    const v = updated.emailVerification;
    if (!PROJECT_NOTIFY_STATUSES.has(updated.status)) emailSkipped = "not_notified";
    else if (v && v.status !== "verified") emailSkipped = "unverified";
    else {
      const res = await deliver(deps, projectStatusCustomer(updated, deps.siteUrl));
      email = { ...res, to: maskTo(updated.contact.email) };
    }
  }
  return { record: updated, statusChanged, email, emailSkipped };
}

export async function updateOrder(deps: ServiceDeps, actor: AdminActor, id: string, raw: unknown): Promise<AdminUpdateResult<OrderRecord> | null> {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const now = new Date().toISOString();
  const status = orderStatuses.find((s) => s.value === r.status)?.value;
  const paymentStatus = paymentStatuses.find((s) => s.value === r.paymentStatus)?.value;
  const note = str(r.note, 4000);
  let statusChanged = false;
  const updated = await deps.store.update("orders", (o) => o.id === id, (o): OrderRecord => {
    const history = [...o.history];
    if (status && status !== o.status) { statusChanged = true; history.push({ at: now, by: actor.name, action: `Durum: ${orderStatuses.find((s) => s.value === status)?.label}`, code: "order.status", value: status, public: true }); }
    if (paymentStatus && paymentStatus !== o.paymentStatus) history.push({ at: now, by: actor.name, action: `Ödeme: ${paymentStatuses.find((s) => s.value === paymentStatus)?.label}` });
    const notes = note ? [...o.notes, { id: newId(), at: now, author: actor.name, text: note }] : o.notes;
    if (note) history.push({ at: now, by: actor.name, action: "Şirket içi not eklendi" });
    return { ...o, status: status ?? o.status, paymentStatus: paymentStatus ?? o.paymentStatus, notes, history, updatedAt: now };
  });
  if (!updated) return null;
  await audit(deps.store, actor, "order.update", updated.number);
  let email: AdminUpdateResult<OrderRecord>["email"] = null;
  let emailSkipped: AdminUpdateResult<OrderRecord>["emailSkipped"];
  if (statusChanged) {
    const v = updated.emailVerification;
    if (!ORDER_NOTIFY_STATUSES.has(updated.status)) emailSkipped = "not_notified";
    else if (v && v.status !== "verified") emailSkipped = "unverified";
    else {
      const res = await deliver(deps, orderStatusCustomer(updated));
      email = { ...res, to: maskTo(updated.customer.email) };
    }
  }
  return { record: updated, statusChanged, email, emailSkipped };
}

const STOCK: StockStatus[] = ["in_stock", "low_stock", "on_order", "out_of_stock"];

export async function updateProductOverride(store: Store, actor: AdminActor, productId: string, raw: unknown) {
  const product = getProductById(productId, "tr");
  if (!product) return null;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const stock = STOCK.includes(r.stock as StockStatus) ? (r.stock as StockStatus) : undefined;
  const mode = r.pricingMode === "quote" ? "quote" : r.pricingMode === "price" ? "price" : undefined;
  const amount = numOrNull(r.amount, 0, 1e9);
  const pricing = mode === "quote" ? { mode: "quote" as const } : mode === "price" && amount !== null ? { mode: "price" as const, amount } : undefined;
  const existing = (await store.all("productOverrides")).find((o) => o.productId === productId);
  const override = {
    productId,
    pricing: pricing ?? existing?.pricing,
    stock: stock ?? existing?.stock,
    published: typeof r.published === "boolean" ? r.published : existing?.published,
    updatedAt: new Date().toISOString(),
    updatedBy: actor.name,
  };
  await store.upsert("productOverrides", (o) => o.productId === productId, override);
  await audit(store, actor, "product.update", product.name);
  return override;
}

export async function setMessageHandled(store: Store, actor: AdminActor, id: string, handled: boolean) {
  const m = await store.update("messages", (x) => x.id === id, (x) => ({ ...x, handled }));
  if (m) await audit(store, actor, handled ? "message.handled" : "message.reopened", m.contact.email);
  return m;
}

/** CSV dışa aktarma (Excel uyumlu, UTF-8 BOM) */
export function toCsv(rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? "");
    return /[";\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(";")).join("\n");
}

export function projectsCsv(list: ProjectRecord[]) {
  return toCsv([
    ["Proje no", "Tarih", "Durum", "Sorumlu", "Ad", "Firma", "E-posta", "E-posta doğrulama", "Dil", "Telefon", "Kullanım alanı", "Önerilen kapasite", "Gerilim", "Güven"],
    ...list.map((p) => [p.number, p.createdAt, projectStatuses.find((s) => s.value === p.status)?.label ?? p.status, p.assignee ?? "", p.contact.name, p.contact.company ?? "", p.contact.email, p.emailVerification?.status ?? "legacy", p.locale ?? "tr", p.contact.phone ?? "", p.input.useCase ? engineText.tr.useCase[p.input.useCase] : p.customerReport.useCaseLabel, p.customerReport.recommended.capacityRange, p.customerReport.recommended.voltage, p.customerReport.confidence]),
  ]);
}

export function ordersCsv(list: OrderRecord[]) {
  return toCsv([
    ["Sipariş no", "Tarih", "Durum", "Ödeme", "Mod", "Müşteri", "E-posta", "Telefon", "Şehir", "Ürünler", "Ara toplam", "Para birimi"],
    ...list.map((o) => [o.number, o.createdAt, orderStatuses.find((s) => s.value === o.status)?.label ?? o.status, paymentStatuses.find((s) => s.value === o.paymentStatus)?.label ?? o.paymentStatus, o.paymentMode, o.customer.name, o.customer.email, o.customer.phone, o.shippingAddress.city, o.items.map((i) => `${i.name} x${i.qty}`).join(" | "), o.subtotal, o.currency]),
  ]);
}
