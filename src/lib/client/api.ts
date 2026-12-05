export interface ApiResult<T> { ok: boolean; status: number; data?: T; error?: string; fieldErrors?: Record<string, string> }

/** İstemci tarafı JSON isteği; ağ hatalarını anlaşılır mesaja çevirir */
export async function postJson<T>(url: string, body: unknown, method = "POST"): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) return { ok: false, status: res.status, error: (json.error as string) || `Beklenmeyen bir hata oluştu (sunucu yanıtı: ${res.status}). Lütfen biraz sonra tekrar deneyin.`, fieldErrors: json.fieldErrors as Record<string, string> | undefined };
    return { ok: true, status: res.status, data: json as T };
  } catch {
    return { ok: false, status: 0, error: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin." };
  }
}
