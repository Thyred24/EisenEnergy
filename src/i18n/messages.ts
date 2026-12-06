import type { Locale } from "./config";
import { common, nav, footer, meta } from "./dict/site";
import { home, pages, contact, forms } from "./dict/corporate";
import { shop } from "./dict/shop";
import { builder } from "./dict/builder";
import { admin } from "./dict/admin";
import { status } from "./dict/api";

/**
 * Tüm çeviri ad alanları. Yeni bir sözlük eklemek için dict/ altında dict({tr,en,de})
 * tanımlayıp buraya ekleyin. Tür, Türkçe sözlükten türetilir.
 */
const namespaces = { common, nav, footer, meta, home, pages, contact, forms, shop, status, builder, admin };

export type Messages = { [K in keyof typeof namespaces]: (typeof namespaces)[K]["tr"] };

const cache = new Map<Locale, Messages>();
export function getMessages(locale: Locale): Messages {
  let m = cache.get(locale);
  if (!m) {
    m = Object.fromEntries(Object.entries(namespaces).map(([k, v]) => [k, v[locale]])) as Messages;
    cache.set(locale, m);
  }
  return m;
}
