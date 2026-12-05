/**
 * Kural tabanlı serbest metin yorumlayıcı (yapay zekâ anahtarı yokken kullanılır).
 * Metindeki açık sayısal ifadeleri ve anahtar kelimeleri alanlara önerir.
 * Sonuçlar yalnızca ÖNERİDİR; kullanıcı sonraki adımlarda düzeltebilir.
 */
import type { ProjectInput, UseCase, Environment, ChargeSource } from "../sizing/types";

export type InterpretPatch = Partial<Pick<ProjectInput,
  "useCase" | "directPowerW" | "directEnergyWh" | "peakPowerW" | "voltage" | "customVoltage" | "runtimeHours" |
  "autonomyDays" | "acLoads" | "chargeSources" | "tempMin" | "tempMax" | "environment" | "vibration" | "weightCritical" | "units"
>>;

export interface InterpretResult {
  mode: "ai" | "rules";
  patch: InterpretPatch;
  found: string[];
}

const n = (s: string) => parseFloat(s.replace(",", "."));

export function interpretWithRules(text: string): InterpretResult {
  const t = text.toLocaleLowerCase("tr-TR");
  const patch: InterpretPatch = {};
  const found: string[] = [];

  const useCases: [RegExp, UseCase, string][] = [
    [/scooter|bisiklet|mikromobil|e-bike|moped/, "micromobility", "Mikromobilite"],
    [/karavan|kamp|tekne evi|mobil yaşam|van /, "mobile-living", "Karavan / mobil yaşam"],
    [/tekne|yat|deniz|marin/, "marine", "Denizcilik"],
    [/güneş|solar|panel/, "solar", "Güneş enerjisi"],
    [/savunma|askeri|saha ekipman|taktik/, "defense", "Savunma / saha"],
    [/robot|agv|forklift|endüstri|fabrika|makine/, "industrial", "Endüstriyel"],
    [/yedek güç|kesinti|depolama|ups|ev /, "ess", "Enerji depolama"],
  ];
  for (const [re, uc, label] of useCases) {
    if (re.test(t)) { patch.useCase = uc; found.push(`Kullanım alanı: ${label}`); break; }
  }

  const v = t.match(/(\d{1,3}(?:[.,]\d)?)\s*(?:v\b|volt)/);
  if (v) {
    const val = n(v[1]);
    const map: Record<number, ProjectInput["voltage"]> = { 12: "12", 12.8: "12", 24: "24", 25.6: "24", 36: "36", 48: "48", 51.2: "48" };
    if (map[val]) patch.voltage = map[val];
    else if (val > 60) patch.voltage = "hv";
    else { patch.voltage = "other"; patch.customVoltage = val; }
    found.push(`Gerilim: ${val} V`);
  }

  const kwh = t.match(/(\d+(?:[.,]\d+)?)\s*kwh/);
  const wh = t.match(/(\d+(?:[.,]\d+)?)\s*wh\b/);
  if (kwh) { patch.directEnergyWh = n(kwh[1]) * 1000; found.push(`Enerji: ${kwh[1]} kWh`); }
  else if (wh) { patch.directEnergyWh = n(wh[1]); found.push(`Enerji: ${wh[1]} Wh`); }

  const kw = t.match(/(\d+(?:[.,]\d+)?)\s*kw\b(?!h)/);
  const w = t.match(/(\d+(?:[.,]\d+)?)\s*(?:w|watt)\b(?!h)/);
  if (kw) { patch.directPowerW = n(kw[1]) * 1000; found.push(`Güç: ${kw[1]} kW`); }
  else if (w) { patch.directPowerW = n(w[1]); found.push(`Güç: ${w[1]} W`); }

  const hours = t.match(/(\d+(?:[.,]\d+)?)\s*(?:saat|sa\b|hours?)/);
  if (hours) { patch.runtimeHours = n(hours[1]); found.push(`Çalışma süresi: ${hours[1]} saat`); }
  const days = t.match(/(\d+)\s*gün/);
  if (days) { patch.autonomyDays = n(days[1]); found.push(`Otonomi: ${days[1]} gün`); }

  const temps = [...t.matchAll(/(-?\s?\d{1,2})\s*(?:°\s?c|derece)/g)].map((m) => parseInt(m[1].replace(/\s/g, ""), 10));
  if (temps.length >= 2) { patch.tempMin = Math.min(...temps); patch.tempMax = Math.max(...temps); found.push(`Sıcaklık: ${patch.tempMin}…${patch.tempMax} °C`); }
  else if (temps.length === 1) {
    if (temps[0] < 15) { patch.tempMin = temps[0]; found.push(`En düşük sıcaklık: ${temps[0]} °C`); }
    else { patch.tempMax = temps[0]; found.push(`En yüksek sıcaklık: ${temps[0]} °C`); }
  }

  const envs: [RegExp, Environment][] = [[/deniz|tekne|yat/, "marine"], [/araç|karavan|kamyon/, "vehicle"], [/saha|arazi/, "field"], [/dış mekan|dış ortam|açık alan|dışarı/, "outdoor"], [/iç mekan|kapalı alan|bina içi/, "indoor"]];
  for (const [re, env] of envs) if (re.test(t)) { patch.environment = env; break; }

  const sources: ChargeSource[] = [];
  if (/güneş|solar|panel/.test(t)) sources.push("solar");
  if (/şebeke(?!siz)|priz|grid/.test(t)) sources.push("grid");
  if (/jeneratör/.test(t)) sources.push("generator");
  if (/alternatör|araç şarj/.test(t)) sources.push("vehicle");
  if (sources.length) { patch.chargeSources = sources; found.push(`Şarj: ${sources.length} kaynak`); }

  if (/220\s?v|230\s?v|ac |inverter|buzdolabı|klima|televizyon|tv/.test(t)) { patch.acLoads = "yes"; found.push("AC (230 V) yük var"); }
  if (/titreşim|sarsıntı/.test(t)) patch.vibration = true;
  if (/hafif|ağırlık kritik|ağırlık önemli/.test(t)) patch.weightCritical = true;
  const units = t.match(/(\d+)\s*(?:adet|ünite|araç için)/);
  if (units) { patch.units = parseInt(units[1], 10); found.push(`Adet: ${units[1]}`); }

  return { mode: "rules", patch, found };
}
