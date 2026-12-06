"use client";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useMemo, type ComponentProps, type ReactNode } from "react";
import { fmt, intlLocale, localizePath, splitLocale, type Locale } from "./config";
import type { Messages } from "./messages";
import { commerceConfig } from "@/lib/config";

interface Ctx { locale: Locale; m: Messages }
const I18nCtx = createContext<Ctx | null>(null);

export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  const value = useMemo(() => ({ locale, m: messages }), [locale, messages]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const c = useContext(I18nCtx);
  if (!c) throw new Error("useI18n I18nProvider içinde kullanılmalı");
  const { locale, m } = c;
  const intl = intlLocale[locale];
  return {
    locale,
    m,
    fmt,
    /** Dile göre önekli iç bağlantı */
    href: (path: string) => localizePath(path, locale),
    /** Para birimi biçimi (para birimi ticari ayardan gelir, biçim arayüz dilinden) */
    price: (amount: number, currency = commerceConfig.currency) => {
      try { return new Intl.NumberFormat(intl, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount); }
      catch { return `${amount.toFixed(2)} ${currency}`; }
    },
    num: (n: number, digits = 1) => new Intl.NumberFormat(intl, { maximumFractionDigits: digits }).format(n),
    date: (iso: string, withTime = false) =>
      new Intl.DateTimeFormat(intl, { day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }).format(new Date(iso)),
  };
}

/** Geçerli sayfanın önek olmadan yolu ("/en/urunler" → "/urunler") */
export function useBasePath() {
  return splitLocale(usePathname() || "/").path;
}

/** Dil önekini otomatik ekleyen yönlendirici */
export function useLocaleRouter() {
  const router = useRouter();
  const { href } = useI18n();
  return {
    push: (p: string, o?: { scroll?: boolean }) => router.push(href(p), o),
    replace: (p: string, o?: { scroll?: boolean }) => router.replace(href(p), o),
    refresh: () => router.refresh(),
  };
}

/** next/link sarmalayıcısı: iç bağlantılara geçerli dilin önekini ekler */
export function Link({ href, ...rest }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const c = useContext(I18nCtx);
  const target = c ? localizePath(href, c.locale) : href;
  return <NextLink href={target} {...rest} />;
}
