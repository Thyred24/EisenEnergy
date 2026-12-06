import "server-only";
import type { Metadata } from "next";
import { locales, localizePath, ogLocale, defaultLocale } from "./config";
import { getBasePath, getI18n } from "./server";
import type { Messages } from "./messages";

type MetaKey = Exclude<keyof Messages["meta"], "siteTitle" | "siteDescription" | "admin">;

/**
 * Sayfa metadata'sı: doğru dilde başlık/açıklama, kanonik adres ve hreflang alternatifleri
 * (tr, en, de, x-default). Alt sayfa `alternates` tanımladığında üst düzeyinkini tamamen
 * değiştirdiği için her sayfa bu yardımcıyı kullanır.
 */
export async function localizedMetadata(opts: { key?: MetaKey; title?: string; description?: string; index?: boolean } = {}): Promise<Metadata> {
  const { locale, m } = await getI18n();
  const base = await getBasePath();
  const [kt, kd] = opts.key ? m.meta[opts.key] : [undefined, undefined];
  const title = opts.title ?? kt;
  const description = opts.description ?? kd ?? m.meta.siteDescription;
  const languages: Record<string, string> = Object.fromEntries(locales.map((l) => [l, localizePath(base, l)]));
  languages["x-default"] = localizePath(base, defaultLocale);
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: localizePath(base, locale), languages },
    openGraph: {
      type: "website",
      siteName: "Eisen Energy",
      locale: ogLocale[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => ogLocale[l]),
      url: localizePath(base, locale),
      ...(title ? { title } : {}),
      description,
      images: [{ url: "/brand/og-image.jpg", width: 1200, height: 630, alt: "Eisen Energy" }],
    },
    ...(opts.index === false ? { robots: { index: false, follow: true } } : {}),
  };
}
