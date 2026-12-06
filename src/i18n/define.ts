import type { Locale } from "./config";

/**
 * Çeviri sözlüğü tanımı: Türkçe metin kaynak kabul edilir; İngilizce ve Almanca
 * aynı anahtarlara sahip olmak ZORUNDADIR (eksik anahtar TypeScript hatası verir).
 * Metinlerde değişkenler {ad} biçimindedir ve fmt() ile doldurulur.
 */
export function dict<T>(d: { tr: T; en: NoInfer<T>; de: NoInfer<T> }): Record<Locale, T> {
  return d;
}

/** İçerik alanları için üç dilli metin */
export type L = Record<Locale, string>;
export const l = (tr: string, en: string, de: string): L => ({ tr, en, de });
