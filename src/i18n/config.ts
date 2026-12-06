/**
 * Dil yapılandırması.
 * Türkçe varsayılan dildir ve öneksiz adreslerde sunulur (/urunler).
 * İngilizce ve Almanca aynı sayfaların önekli karşılıklarıdır (/en/urunler, /de/urunler).
 * Böylece mevcut Türkçe adresler ve iç bağlantılar değişmez.
 */
export const locales = ["tr", "en", "de"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "tr";

export const localeNames: Record<Locale, string> = { tr: "Türkçe", en: "English", de: "Deutsch" };
export const localeShort: Record<Locale, string> = { tr: "TR", en: "EN", de: "DE" };
export const ogLocale: Record<Locale, string> = { tr: "tr_TR", en: "en_US", de: "de_DE" };
export const intlLocale: Record<Locale, string> = { tr: "tr-TR", en: "en-GB", de: "de-DE" };

export const LOCALE_HEADER = "x-eisen-locale";
export const PATH_HEADER = "x-eisen-path";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (locales as readonly string[]).includes(v);
}

/** "/en/urunler" → { locale: "en", path: "/urunler" } */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const m = pathname.match(/^\/(en|de|tr)(?=\/|$)/);
  if (!m) return { locale: defaultLocale, path: pathname || "/" };
  const rest = pathname.slice(m[0].length) || "/";
  return { locale: m[1] as Locale, path: rest };
}

/** Dile göre önekli yol: localizePath("/urunler", "en") → "/en/urunler" */
export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/api/")) return path;
  const clean = splitLocale(path).path;
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Metin şablonu: fmt("{n} ürün", { n: 3 }) */
export function fmt(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}
