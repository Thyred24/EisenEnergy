import { commerceConfig } from "./config";
import { intlLocale, type Locale } from "@/i18n/config";

export function formatPrice(amount: number, currency = commerceConfig.currency, locale?: Locale) {
  try {
    return new Intl.NumberFormat(locale ? intlLocale[locale] : commerceConfig.locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function formatNumber(n: number, digits = 1, locale: Locale = "tr") {
  return new Intl.NumberFormat(intlLocale[locale], { maximumFractionDigits: digits }).format(n);
}

export function formatDate(iso: string, withTime = false, locale: Locale = "tr") {
  const d = new Date(iso);
  return new Intl.DateTimeFormat(intlLocale[locale], {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(d);
}

export function maskEmail(email: string) {
  const [u, d] = email.split("@");
  if (!d) return email;
  return `${u.slice(0, 2)}${"•".repeat(Math.max(2, u.length - 2))}@${d}`;
}

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/** Tahmin edilemeyen, okunabilir kısa kod (karışabilecek karakterler hariç) */
export function randomCode(len = 5) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(len);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function newId() {
  return globalThis.crypto.randomUUID();
}

export function datePart(d = new Date()) {
  const y = String(d.getFullYear()).slice(2);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}
