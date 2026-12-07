import { commerceConfig } from "../config";
import { datePart, newId, randomCode } from "../format";
import { isEmail, isPhone, str, type FieldErrors } from "../validation";
import { orderNewCompany, orderReceivedCustomer } from "../email/templates";
import type { Address, OrderItem, OrderRecord } from "../store/types";
import { deliver, msgs, type ServiceDeps } from "./deps";
import { checkOrderVerification, orderVerificationEnabled } from "./orderVerification";
import { fmt, type Locale } from "@/i18n/config";
import { serverMessages } from "@/i18n/server-messages";
import type { FormMsgsT } from "./_types";
import { getCatalog } from "./catalog";
import { evaluatePromo, promotionsEnabled } from "./promotions";

export interface CheckoutPayload {
  items: { productId: string; qty: number }[];
  customer: { name: string; email: string; phone: string; company?: string; taxId?: string };
  shippingAddress: Address;
  billingSame: boolean;
  billingAddress?: Address;
  customerNote?: string;
  consents: { kvkk: boolean; distanceSales: boolean };
  promoCode?: string;
}

export type ServiceResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; fieldErrors?: FieldErrors };

function readAddress(raw: unknown, prefix: string, errors: FieldErrors, f: FormMsgsT): Address {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const a: Address = { line: str(r.line, 300), district: str(r.district, 80), city: str(r.city, 80), postalCode: str(r.postalCode, 12), country: str(r.country, 60) || "Türkiye" };
  if (a.line.length < 5) errors[`${prefix}.line`] = f.address;
  if (a.city.length < 2) errors[`${prefix}.city`] = f.city;
  return a;
}

export function shippingNote(locale: Locale = "tr") {
  const t = serverMessages(locale).api;
  return commerceConfig.shipping.mode === "tbd" ? t.shippingTbd : commerceConfig.shipping.mode === "free" ? t.shippingFree : t.shippingFlat;
}

export async function createOrder(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<{ number: string; email: string; paymentMode: string }>> {
  const t = msgs(deps);
  if (deps.payment.mode === "unavailable") return { ok: false, status: 503, error: t.api.paymentUnavailable };
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const errors: FieldErrors = {};
  const c = (r.customer && typeof r.customer === "object" ? r.customer : {}) as Record<string, unknown>;
  const customer = { name: str(c.name, 120), email: str(c.email, 160).toLowerCase(), phone: str(c.phone, 30), company: str(c.company, 160), taxId: str(c.taxId, 20) };
  if (customer.name.length < 2) errors["customer.name"] = t.forms.name;
  if (!isEmail(customer.email)) errors["customer.email"] = t.forms.email;
  if (!isPhone(customer.phone)) errors["customer.phone"] = t.forms.phone;
  const shippingAddress = readAddress(r.shippingAddress, "shipping", errors, t.forms);
  const billingSame = r.billingSame !== false;
  const billingAddress = billingSame ? shippingAddress : readAddress(r.billingAddress, "billing", errors, t.forms);
  const consents = (r.consents && typeof r.consents === "object" ? r.consents : {}) as Record<string, unknown>;
  if (consents.kvkk !== true) errors["consents.kvkk"] = t.forms.kvkk;
  if (consents.distanceSales !== true) errors["consents.distanceSales"] = t.forms.distanceSales;

  const priced = await priceItems(deps, r.items);
  if (!priced.ok) return priced;
  const { items, subtotal } = priced.data;
  if (Object.keys(errors).length) return { ok: false, status: 422, error: t.forms.checkFields, fieldErrors: errors };

  // Ödeme öncesi e-posta doğrulaması: e-posta teslim yolu varsa ZORUNLU
  const verifyOn = orderVerificationEnabled(deps);
  let verificationId: string | undefined;
  if (verifyOn) {
    const v = await checkOrderVerification(deps, r.verificationId, customer.email);
    if (!v.ok) return { ok: false, status: v.status, error: v.error, fieldErrors: { verification: v.error } };
    verificationId = v.record.id;
  }

  // Promosyon: kod istemciden gelir, indirim YALNIZCA sunucuda yeniden hesaplanır
  let discount = 0;
  let promoCode: string | undefined;
  if (typeof r.promoCode === "string" && r.promoCode.trim()) {
    const orders = await deps.store.all("orders");
    const promo = evaluatePromo(deps.promotions, r.promoCode, subtotal, { redemptions: (c) => orders.filter((o) => o.promoCode === c).length, locale: deps.locale });
    if (!promo.ok) return { ok: false, status: 422, error: promo.reason, fieldErrors: { promoCode: promo.reason } };
    discount = promo.discount;
    promoCode = promo.code;
  }
  const shippingAmount = commerceConfig.shipping.mode === "flat" ? commerceConfig.shipping.flatAmount : 0;
  const now = new Date().toISOString();
  const order: OrderRecord = {
    id: newId(),
    number: `EE-S-${datePart()}-${randomCode(5)}`,
    createdAt: now,
    updatedAt: now,
    status: "received",
    paymentStatus: deps.payment.mode === "test" ? "test_approved" : "pending",
    paymentMode: deps.payment.mode === "test" ? "test" : "live",
    paymentProvider: deps.payment.name,
    currency: commerceConfig.currency,
    items,
    subtotal,
    discount: discount || undefined,
    promoCode,
    shippingNote: shippingNote(deps.locale),
    locale: deps.locale,
    total: Math.round((subtotal - discount + shippingAmount) * 100) / 100,
    customer,
    shippingAddress,
    billingAddress,
    customerNote: str(r.customerNote, 1000),
    emailVerification: verifyOn ? { status: "verified", verifiedAt: now } : { status: "not_configured" },
    notes: [],
    history: [{ at: now, by: "Sistem", action: deps.payment.mode === "test" ? "Sipariş test modunda oluşturuldu" : "Sipariş oluşturuldu, ödeme bekleniyor", code: deps.payment.mode === "test" ? "order.created_test" : "order.created", public: true }],
  };
  await deps.store.insert("orders", order);
  // Doğrulama tek kullanımlık: aynı kodla ikinci sipariş oluşturulamaz
  if (verificationId) await deps.store.update("verifications", (v) => v.id === verificationId, (v) => ({ ...v, usedAt: now, orderId: order.id }));
  // "Siparişiniz alındı" yalnızca doğrulanmış adrese (yapılandırma yoksa zaten gönderilmez)
  if (verifyOn) await deliver(deps, orderReceivedCustomer(order));
  for (const to of deps.notify.orders) await deliver(deps, orderNewCompany(order, to, deps.siteUrl));
  return { ok: true, data: { number: order.number, email: order.customer.email, paymentMode: order.paymentMode } };
}

/** Hesapsız sipariş takibi: numara VE e-posta eşleşmeli; yalnızca güvenli alanlar döner */
export async function trackOrder(deps: Pick<ServiceDeps, "store" | "locale">, raw: unknown) {
  const t = serverMessages(deps.locale).api;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const number = str(r.number, 40).toUpperCase();
  const email = str(r.email, 160).toLowerCase();
  if (!number || !isEmail(email)) return { ok: false as const, status: 400, error: t.orderTrackMissing };
  const o = (await deps.store.all("orders")).find((x) => x.number === number && x.customer.email === email);
  if (!o) return { ok: false as const, status: 404, error: t.orderNotFound };
  return {
    ok: true as const,
    data: {
      number: o.number, createdAt: o.createdAt, status: o.status, paymentStatus: o.paymentStatus, paymentMode: o.paymentMode,
      items: o.items.map((i) => ({ name: i.name, slug: i.slug, qty: i.qty })), currency: o.currency, subtotal: o.subtotal, shippingNote: shippingNote(deps.locale),
      // Yalnızca müşteriye açık olaylar; metin istemcide dil bağımsız anahtardan üretilir
      history: o.history
        .filter((h) => h.public || h.by === "Sistem" || h.action.startsWith("Durum"))
        .map((h) => ({ at: h.at, code: h.code ?? (h.action.startsWith("Durum") ? "order.status" : "order.created"), value: h.value, action: h.action })),
    },
  };
}

/** Fiyatlar istemciden ALINMAZ; sunucudaki katalogdan yeniden hesaplanır */
export async function priceItems(deps: Pick<ServiceDeps, "store"> & { locale?: Locale }, rawItemsIn: unknown): Promise<ServiceResult<{ items: OrderItem[]; subtotal: number }>> {
  const t = serverMessages(deps.locale ?? "tr").api;
  // Sipariş satırlarındaki ürün adı kayıt için Türkçe katalogdan alınır (yönetim paneli ve fatura dili)
  const catalog = await getCatalog(deps.store);
  const rawItems = Array.isArray(rawItemsIn) ? (rawItemsIn as unknown[]).slice(0, 50) : [];
  const items: OrderItem[] = [];
  for (const it of rawItems) {
    const o = (it && typeof it === "object" ? it : {}) as Record<string, unknown>;
    const p = catalog.find((x) => x.id === o.productId);
    const qty = Math.round(Number(o.qty));
    if (!p || !Number.isFinite(qty) || qty < 1) continue;
    if (p.pricing.mode !== "price") return { ok: false, status: 400, error: fmt(t.quoteOnly, { name: p.name }) };
    if (p.stock === "out_of_stock") return { ok: false, status: 409, error: fmt(t.outOfStock, { name: p.name }) };
    const q = Math.min(qty, commerceConfig.maxQtyPerItem);
    items.push({ productId: p.id, slug: p.slug, name: p.name, unitPrice: p.pricing.amount, qty: q, lineTotal: Math.round(p.pricing.amount * q * 100) / 100 });
  }
  if (!items.length) return { ok: false, status: 400, error: t.emptyCart };
  const subtotal = Math.round(items.reduce((s, i) => s + i.lineTotal, 0) * 100) / 100;
  return { ok: true, data: { items, subtotal } };
}

/** Ödeme sayfasındaki "Uygula" düğmesi için önizleme; sipariş sırasında yeniden doğrulanır */
export async function previewPromo(deps: ServiceDeps, raw: unknown): Promise<ServiceResult<{ code: string; discount: number; label: string; subtotal: number; total: number }>> {
  if (!promotionsEnabled(deps.promotions)) return { ok: false, status: 404, error: msgs(deps).api.promoDisabled };
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const priced = await priceItems(deps, r.items);
  if (!priced.ok) return priced;
  const orders = await deps.store.all("orders");
  const promo = evaluatePromo(deps.promotions, r.code, priced.data.subtotal, { redemptions: (c) => orders.filter((o) => o.promoCode === c).length, locale: deps.locale });
  if (!promo.ok) return { ok: false, status: 422, error: promo.reason };
  return { ok: true, data: { code: promo.code, discount: promo.discount, label: promo.label, subtotal: priced.data.subtotal, total: Math.round((priced.data.subtotal - promo.discount) * 100) / 100 } };
}
