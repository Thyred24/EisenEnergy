/** Bağımlılıksız, sunucu ve istemcide ortak kullanılan doğrulama yardımcıları. */
import type { ProjectInput, LoadItem, UseCase, Environment, VoltageChoice, ChargeSource } from "./sizing/types";
import { emptyInput } from "./sizing/common";

export type FieldErrors = Record<string, string>;

export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
export const isPhone = (s: string) => /^[+()\d\s-]{7,20}$/.test(s.trim());

export function str(v: unknown, max = 500): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function numOrNull(v: unknown, min = -1e9, max = 1e9): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v.replace(",", ".")) : NaN;
  if (!Number.isFinite(n)) return null;
  return Math.min(max, Math.max(min, n));
}

function oneOf<T extends string>(v: unknown, list: readonly T[], fallback: T): T {
  return typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : fallback;
}

const USE_CASES: readonly (UseCase | "")[] = ["", "ess", "solar", "mobile-living", "marine", "micromobility", "industrial", "defense", "other"];
const ENVS: readonly (Environment | "")[] = ["", "indoor", "outdoor", "vehicle", "marine", "field"];
const VOLTS: readonly VoltageChoice[] = ["unknown", "12", "24", "36", "48", "hv", "other"];
const SOURCES: readonly ChargeSource[] = ["grid", "solar", "generator", "vehicle", "other"];

/** Dışarıdan gelen proje girdisini güvenli ve tutarlı bir ProjectInput'a dönüştürür */
export function sanitizeProjectInput(raw: unknown): ProjectInput {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const base = emptyInput();
  const loads: LoadItem[] = Array.isArray(r.loads)
    ? (r.loads as unknown[]).slice(0, 40).map((l, i) => {
        const o = (l && typeof l === "object" ? l : {}) as Record<string, unknown>;
        return {
          id: str(o.id, 40) || `l${i}`,
          name: str(o.name, 80),
          watts: numOrNull(o.watts, 0, 1_000_000),
          qty: Math.round(numOrNull(o.qty, 1, 1000) ?? 1),
          hoursPerDay: numOrNull(o.hoursPerDay, 0, 24),
        };
      })
    : [];
  return {
    ...base,
    description: str(r.description, 4000),
    useCase: oneOf(r.useCase, USE_CASES, ""),
    loadMode: r.loadMode === "direct" ? "direct" : "list",
    loads,
    directPowerW: numOrNull(r.directPowerW, 0, 10_000_000),
    directEnergyWh: numOrNull(r.directEnergyWh, 0, 100_000_000),
    peakPowerW: numOrNull(r.peakPowerW, 0, 10_000_000),
    voltage: oneOf(r.voltage, VOLTS, "unknown"),
    customVoltage: numOrNull(r.customVoltage, 1, 2000),
    runtimeHours: numOrNull(r.runtimeHours, 0, 10_000),
    autonomyDays: numOrNull(r.autonomyDays, 0, 60),
    acLoads: oneOf(r.acLoads, ["yes", "no", "unknown"] as const, "unknown"),
    chargeSources: Array.isArray(r.chargeSources)
      ? Array.from(new Set((r.chargeSources as unknown[]).filter((s): s is ChargeSource => typeof s === "string" && (SOURCES as readonly string[]).includes(s))))
      : [],
    tempMin: numOrNull(r.tempMin, -60, 100),
    tempMax: numOrNull(r.tempMax, -60, 100),
    environment: oneOf(r.environment, ENVS, ""),
    vibration: r.vibration === true,
    weightCritical: r.weightCritical === true,
    spaceNote: str(r.spaceNote, 200),
    units: Math.round(numOrNull(r.units, 1, 100000) ?? 1),
    timeline: str(r.timeline, 120),
  };
}

export interface ContactPayload {
  name: string; company: string; email: string; phone: string; city: string; message: string; consent: boolean;
}

export function validateContact(raw: unknown, opts: { requirePhone?: boolean; requireMessage?: boolean } = {}) {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const data: ContactPayload = {
    name: str(r.name, 120),
    company: str(r.company, 160),
    email: str(r.email, 160).toLowerCase(),
    phone: str(r.phone, 30),
    city: str(r.city, 80),
    message: str(r.message, 4000),
    consent: r.consent === true,
  };
  const errors: FieldErrors = {};
  if (data.name.length < 2) errors.name = "Ad soyad giriniz.";
  if (!isEmail(data.email)) errors.email = "Geçerli bir e-posta adresi giriniz.";
  if (opts.requirePhone && !isPhone(data.phone)) errors.phone = "Geçerli bir telefon numarası giriniz.";
  else if (data.phone && !isPhone(data.phone)) errors.phone = "Telefon numarası geçersiz görünüyor.";
  if (opts.requireMessage && data.message.length < 10) errors.message = "Mesajınız en az 10 karakter olmalı.";
  if (!data.consent) errors.consent = "Devam etmek için aydınlatma metnini onaylamanız gerekir.";
  return { data, errors, ok: Object.keys(errors).length === 0 };
}
