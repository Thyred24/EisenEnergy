import type { Locale } from "./config";
import { forms } from "./dict/corporate";
import { api, status, mail } from "./dict/api";

/** Sunucu tarafı mesajlar (API yanıtları, durum etiketleri, e-posta metinleri) */
export function serverMessages(locale: Locale) {
  return { forms: forms[locale], api: api[locale], status: status[locale], mail: mail[locale] };
}
export type ServerMessages = ReturnType<typeof serverMessages>;
