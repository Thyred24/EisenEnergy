"use client";
import { useEffect, useId, useRef, useState } from "react";
import { locales, localeNames, localeShort, localizePath, type Locale } from "@/i18n/config";
import { useBasePath, useI18n } from "@/i18n/client";
import { Icon } from "./Icon";

/** Aynı sayfanın diğer dildeki karşılığı (sorgu parametreleri korunur) */
function useAlternate() {
  const base = useBasePath();
  return (target: Locale) => localizePath(base, target);
}

/**
 * Dil seçici — klavye ve ekran okuyucu uyumlu açılır liste.
 * Düğme aria-expanded / aria-controls taşır; bağlantılar lang ve hreflang ile işaretlidir;
 * Esc ve dışarı tıklama kapatır, açılınca odak geçerli dile taşınır.
 */
export function LanguageSwitcher({ variant = "menu" }: { variant?: "menu" | "inline" }) {
  const { locale, m, fmt } = useI18n();
  const alt = useAlternate();
  const [open, setOpen] = useState(false);
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const withQuery = (href: string) => (typeof window !== "undefined" ? href + window.location.search + window.location.hash : href);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    wrap.current?.querySelector<HTMLAnchorElement>('a[aria-current="true"]')?.focus();
    return () => { document.removeEventListener("mousedown", onDoc); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (variant === "inline") {
    return (
      <nav className="lang-inline" aria-label={m.common.languageMenu}>
        {locales.map((l) => (
          <a key={l} href={alt(l)} lang={l} hrefLang={l} aria-current={l === locale ? "true" : undefined} onClick={(e) => { e.currentTarget.href = withQuery(alt(l)); }}>
            {localeNames[l]}
          </a>
        ))}
      </nav>
    );
  }

  return (
    <div className="lang" ref={wrap}>
      <button ref={btn} type="button" className="icon-btn lang-btn" aria-expanded={open} aria-controls={`${id}-list`} onClick={() => setOpen((v) => !v)}
        aria-label={`${m.common.languageMenu} — ${fmt(m.common.languageCurrent, { name: localeNames[locale] })}`}>
        <Icon name="globe" /><span aria-hidden="true">{localeShort[locale]}</span>
      </button>
      <ul id={`${id}-list`} className={`lang-list ${open ? "open" : ""}`} hidden={!open}>
        {locales.map((l) => (
          <li key={l}>
            <a href={alt(l)} lang={l} hrefLang={l} aria-current={l === locale ? "true" : undefined} onClick={(e) => { e.currentTarget.href = withQuery(alt(l)); }}>
              <span className="mono">{localeShort[l]}</span> {localeNames[l]}
              {l === locale && <Icon name="check" />}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
