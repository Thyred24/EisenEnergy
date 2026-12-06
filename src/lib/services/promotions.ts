import type { PromotionRule } from "@/content/promotions";
import { formatPrice } from "../format";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/config";
import { api } from "@/i18n/dict/api";

export type PromoResult =
  | { ok: true; code: string; discount: number; label: string }
  | { ok: false; reason: string };

export const promotionsEnabled = (rules: PromotionRule[]) => rules.some((r) => r.active);

export function normalizePromoCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const c = raw.trim().toUpperCase();
  return /^[A-Z0-9-]{3,32}$/.test(c) ? c : null;
}

const day = (s: string, end = false) => new Date(`${s}T${end ? "23:59:59.999" : "00:00:00"}`);

/**
 * Promosyon kodunu YALNIZCA sunucu tarafında değerlendirir.
 * İndirim, sunucunun katalogdan hesapladığı ara toplama uygulanır.
 */
export function evaluatePromo(rules: PromotionRule[], rawCode: unknown, subtotal: number, opts: { now?: Date; redemptions?: (code: string) => number; locale?: Locale } = {}): PromoResult {
  const t = api[opts.locale ?? "tr"];
  if (!promotionsEnabled(rules)) return { ok: false, reason: t.promoDisabled };
  const code = normalizePromoCode(rawCode);
  const generic = t.promoInvalid;
  if (!code) return { ok: false, reason: generic };
  const rule = rules.find((r) => r.active && r.code.toUpperCase() === code);
  if (!rule) return { ok: false, reason: generic };
  const now = opts.now ?? new Date();
  if (rule.validFrom && now < day(rule.validFrom)) return { ok: false, reason: generic };
  if (rule.validUntil && now > day(rule.validUntil, true)) return { ok: false, reason: generic };
  if (rule.minSubtotal && subtotal < rule.minSubtotal) return { ok: false, reason: fmt(t.promoMin, { amount: formatPrice(rule.minSubtotal, undefined, opts.locale) }) };
  if (rule.maxRedemptions && opts.redemptions && opts.redemptions(code) >= rule.maxRedemptions) return { ok: false, reason: generic };
  if (!(rule.value > 0)) return { ok: false, reason: generic };
  const raw = rule.type === "percent" ? (subtotal * Math.min(rule.value, 100)) / 100 : rule.value;
  const discount = Math.round(Math.min(raw, subtotal) * 100) / 100;
  return { ok: true, code, discount, label: rule.description };
}
