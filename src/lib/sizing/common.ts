/** İstemci ve sunucuda ortak, hassas olmayan boyutlandırma yardımcıları */
import { sizingAssumptions as A } from "./assumptions";
import type { ProjectInput, UseCase } from "./types";
import { intlLocale, type Locale } from "@/i18n/config";

export const useCaseLabels: Record<UseCase, string> = {
  ess: "Enerji depolama / yedek güç",
  solar: "Güneş enerjisi depolama",
  "mobile-living": "Karavan / mobil yaşam",
  marine: "Denizcilik",
  micromobility: "Mikromobilite",
  industrial: "Endüstriyel ekipman",
  defense: "Savunma / saha uygulaması",
  other: "Diğer / özel uygulama",
};

export const environmentLabels = {
  indoor: "İç mekân",
  outdoor: "Dış mekân",
  vehicle: "Araç üstü",
  marine: "Deniz ortamı",
  field: "Saha / arazi",
} as const;

export const chargeSourceLabels = {
  grid: "Şebeke",
  solar: "Güneş paneli",
  generator: "Jeneratör",
  vehicle: "Araç alternatörü",
  other: "Diğer",
} as const;

export function emptyInput(): ProjectInput {
  return {
    description: "",
    useCase: "",
    loadMode: "list",
    loads: [],
    directPowerW: null,
    directEnergyWh: null,
    peakPowerW: null,
    voltage: "unknown",
    customVoltage: null,
    runtimeHours: null,
    autonomyDays: null,
    acLoads: "unknown",
    chargeSources: [],
    tempMin: null,
    tempMax: null,
    environment: "",
    vibration: false,
    weightCritical: false,
    spaceNote: "",
    units: 1,
    timeline: "",
  };
}

export const pos = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;
export const num = (n: number | null | undefined): n is number => typeof n === "number" && Number.isFinite(n);

export function fmtW(w: number, locale: Locale = "tr") {
  const l = intlLocale[locale];
  if (w >= 1000) return `${(w / 1000).toLocaleString(l, { maximumFractionDigits: 1 })} kW`;
  return `${Math.round(w).toLocaleString(l)} W`;
}
export function fmtWh(wh: number, locale: Locale = "tr") {
  const l = intlLocale[locale];
  if (wh >= 1000) return `${(Math.ceil(wh / 100) / 10).toLocaleString(l, { maximumFractionDigits: 1 })} kWh`;
  return `${(Math.ceil(wh / 10) * 10).toLocaleString(l)} Wh`;
}

export interface LoadSummary {
  continuousW: number | null;
  dailyWh: number | null;
  peakW: number | null;
  peakEstimated: boolean;
  loadsMissingHours: number;
}

export function summarizeLoads(input: ProjectInput): LoadSummary {
  let continuousW: number | null = null;
  let dailyWh: number | null = null;
  let loadsMissingHours = 0;

  if (input.loadMode === "list") {
    const valid = input.loads.filter((l) => pos(l.watts) && pos(l.qty));
    if (valid.length) {
      continuousW = valid.reduce((s, l) => s + (l.watts as number) * l.qty, 0) * A.simultaneity.value;
      const withHours = valid.filter((l) => pos(l.hoursPerDay));
      loadsMissingHours = valid.length - withHours.length;
      if (withHours.length) {
        dailyWh = withHours.reduce((s, l) => s + (l.watts as number) * l.qty * (l.hoursPerDay as number), 0);
      }
    }
  } else {
    continuousW = pos(input.directPowerW) ? input.directPowerW : null;
    dailyWh = pos(input.directEnergyWh) ? input.directEnergyWh : null;
  }

  let peakW: number | null = null;
  let peakEstimated = false;
  if (pos(input.peakPowerW)) peakW = input.peakPowerW;
  else if (continuousW) { peakW = continuousW * A.defaultPeakFactor.value; peakEstimated = true; }

  return { continuousW, dailyWh, peakW, peakEstimated, loadsMissingHours };
}


/**
 * İnverter bu mimaride anlamlı mı?
 *  - required: kullanıcı AC (230 V) yük besleyeceğini belirtti
 *  - possible: AC yük belirsiz ve uygulama tipik olarak AC çıkış içerir (depolama, güneş, karavan, denizcilik, diğer)
 *  - none    : AC yük yok ya da uygulama doğrudan DC çalışır (mikromobilite, endüstriyel DC ekipman, saha sistemleri)
 */
export type InverterContext = "required" | "possible" | "none";
const AC_TYPICAL: readonly string[] = ["ess", "solar", "mobile-living", "marine", "other"];
export function inverterContext(input: Pick<ProjectInput, "acLoads" | "useCase">): InverterContext {
  if (input.acLoads === "yes") return "required";
  if (input.acLoads === "no") return "none";
  return AC_TYPICAL.includes(input.useCase) ? "possible" : "none";
}
