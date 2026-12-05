import "server-only";
import { interpretWithRules, type InterpretResult, type InterpretPatch } from "./rules";

/**
 * Anthropic Messages API ile serbest metni yapılandırılmış alanlara çevirir.
 * Anahtar yalnızca sunucuda okunur. Anahtar yoksa veya çağrı başarısız olursa
 * kural tabanlı yorumlayıcıya düşer. Yapay zekâ SAYISAL TASARIM KARARI VERMEZ;
 * yalnızca metinde açıkça geçen bilgileri alanlara taşır.
 */
export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const SYSTEM = `Sen bir batarya projesi ön görüşme asistanısın. Kullanıcının Türkçe ihtiyaç metninden YALNIZCA açıkça belirtilen bilgileri çıkar.
Tahmin yapma, değer uydurma. Yalnızca şu anahtarlara sahip tek bir JSON nesnesi döndür (bilinmeyenleri dahil etme):
useCase: "ess"|"solar"|"mobile-living"|"marine"|"micromobility"|"industrial"|"defense"|"other"
directPowerW, directEnergyWh, peakPowerW, runtimeHours, autonomyDays, tempMin, tempMax, units: sayı
voltage: "12"|"24"|"36"|"48"|"hv"|"other", customVoltage: sayı
acLoads: "yes"|"no"
chargeSources: dizi ("grid"|"solar"|"generator"|"vehicle"|"other")
environment: "indoor"|"outdoor"|"vehicle"|"marine"|"field"
vibration, weightCritical: boolean
found: kullanıcıya gösterilecek kısa Türkçe tespit cümleleri dizisi`;

const allowed = new Set(["useCase","directPowerW","directEnergyWh","peakPowerW","voltage","customVoltage","runtimeHours","autonomyDays","acLoads","chargeSources","tempMin","tempMax","environment","vibration","weightCritical","units"]);

export async function interpretText(text: string): Promise<InterpretResult> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return interpretWithRules(text);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
        max_tokens: 600,
        system: SYSTEM,
        messages: [{ role: "user", content: text.slice(0, 4000) }],
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`AI ${res.status}`);
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const raw = data.content?.find((c) => c.type === "text")?.text ?? "";
    const json = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1)) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(json)) if (allowed.has(k)) patch[k] = v;
    const found = Array.isArray(json.found) ? (json.found as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 10) : [];
    return { mode: "ai", patch: patch as InterpretPatch, found };
  } catch (e) {
    console.error("[ai] yorumlama başarısız, kural tabanlı yönteme geçildi:", e);
    return interpretWithRules(text);
  }
}
