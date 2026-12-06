import { LOCALE_HEADER, defaultLocale, type Locale } from "@/i18n/config";
import { common } from "@/i18n/dict/site";

export interface ApiResult<T> { ok: boolean; status: number; data?: T; error?: string; fieldErrors?: Record<string, string> }

/**
 * İstemci tarafı JSON isteği; ağ hatalarını anlaşılır mesaja çevirir.
 * Ziyaretçinin dili `x-eisen-locale` başlığıyla gönderilir; sunucu mesajları bu dilde döner.
 */
export async function postJson<T>(url: string, body: unknown, locale: Locale = defaultLocale, method = "POST"): Promise<ApiResult<T>> {
  const t = common[locale];
  try {
    const res = await fetch(url, { method, headers: { "content-type": "application/json", [LOCALE_HEADER]: locale }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, status: res.status, error: (json.error as string) || t.unexpected.replace("{status}", String(res.status)), fieldErrors: json.fieldErrors as Record<string, string> | undefined };
    return { ok: true, status: res.status, data: json as T };
  } catch {
    return { ok: false, status: 0, error: t.networkError };
  }
}
