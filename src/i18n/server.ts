import "server-only";
import { headers } from "next/headers";
import { LOCALE_HEADER, PATH_HEADER, defaultLocale, isLocale, type Locale } from "./config";
import { getMessages } from "./messages";

/** Middleware'in ilettiği dil (sunucu bileşenleri ve metadata için) */
export async function getLocale(): Promise<Locale> {
  const h = await headers();
  const v = h.get(LOCALE_HEADER);
  return isLocale(v) ? v : defaultLocale;
}

/** Öneksiz sayfa yolu (hreflang ve dil seçici için) */
export async function getBasePath(): Promise<string> {
  const h = await headers();
  return h.get(PATH_HEADER) || "/";
}

export async function getI18n() {
  const locale = await getLocale();
  return { locale, m: getMessages(locale) };
}

/** API isteklerinde dil: istemcinin gönderdiği başlık, yoksa Accept-Language, yoksa Türkçe */
export function localeFromRequest(req: Request): Locale {
  const v = req.headers.get(LOCALE_HEADER);
  if (isLocale(v)) return v;
  const al = (req.headers.get("accept-language") || "").toLowerCase();
  if (al.startsWith("de")) return "de";
  if (al.startsWith("en")) return "en";
  return defaultLocale;
}
