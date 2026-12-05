export type UseCase =
  | "ess"
  | "solar"
  | "mobile-living"
  | "marine"
  | "micromobility"
  | "industrial"
  | "defense"
  | "other";

export type Environment = "indoor" | "outdoor" | "vehicle" | "marine" | "field";
export type VoltageChoice = "unknown" | "12" | "24" | "36" | "48" | "hv" | "other";
export type ChargeSource = "grid" | "solar" | "generator" | "vehicle" | "other";

export interface LoadItem {
  id: string;
  name: string;
  watts: number | null;
  qty: number;
  hoursPerDay: number | null;
}

export interface ProjectInput {
  description: string;
  useCase: UseCase | "";
  loadMode: "list" | "direct";
  loads: LoadItem[];
  /** Doğrudan giriş: sürekli güç (W) ve günlük enerji (Wh) */
  directPowerW: number | null;
  directEnergyWh: number | null;
  /** Kalkış / tepe gücü (W) — motor, kompresör vb. */
  peakPowerW: number | null;
  voltage: VoltageChoice;
  customVoltage: number | null;
  /** Belirtilen yükte kesintisiz çalışma süresi (saat) */
  runtimeHours: number | null;
  /** Şarj olmadan geçirilecek gün sayısı */
  autonomyDays: number | null;
  acLoads: "yes" | "no" | "unknown";
  chargeSources: ChargeSource[];
  tempMin: number | null;
  tempMax: number | null;
  environment: Environment | "";
  vibration: boolean;
  weightCritical: boolean;
  spaceNote: string;
  units: number;
  timeline: string;
}

export type IssueLevel = "missing" | "conflict" | "warning" | "review";

export interface Issue {
  id: string;
  level: IssueLevel;
  field?: string;
  message: string;
  /** Kullanıcıya sorulacak ek soru */
  question?: string;
}

export interface CustomerReport {
  generatedAt: string;
  confidence: "düşük" | "orta" | "yüksek";
  summary: string[];
  useCaseLabel: string;
  recommended: {
    technology: string;
    technologyNote: string;
    voltage: string;
    voltageNote: string;
    /** Yüke ulaşması gereken enerjiden kayıplar düşülerek bulunan, bataryadan çekilecek kullanılabilir enerji */
    usableEnergy: string;
    capacityRange: string;
    capacityNote: string;
    /** Yalnızca inverterin anlamlı olduğu mimarilerde dolu; aksi hâlde null */
    inverter: { label: string; detail: string; basis: "user" | "estimated" | "missing"; required: boolean } | null;
    powerNote: string;
    equipment: { name: string; reason: string }[];
  };
  rationale: string[];
  assumptions: string[];
  /** Varsayımların kaynak/durum bilgisi (müşteriye de gösterilir) */
  assumptionSources: { label: string; value: string; status: "kaynaklı" | "türetilmiş" | "geçici varsayım"; source: string }[];
  toVerify: string[];
  engineerReviewRequired: boolean;
  disclaimer: string;
}

export interface ComponentLine {
  item: string;
  qty: string;
  requirement: string;
  status: "taslak" | "doğrulanmalı" | "veri yok";
}

export interface CompanyReport {
  generatedAt: string;
  reviewStatus: "Mühendis incelemesi bekliyor";
  inputsUsed: { label: string; value: string }[];
  calculations: { label: string; value: string; formula?: string }[];
  packDraft: { label: string; value: string }[];
  components: ComponentLine[];
  assumptions: string[];
  limits: string[];
  missing: string[];
  compatibility: string[];
  costNote: string;
  supplyNote: string;
  riskFlags: string[];
}

export interface AnalysisResult {
  issues: Issue[];
  customer: CustomerReport;
  company: CompanyReport;
}
