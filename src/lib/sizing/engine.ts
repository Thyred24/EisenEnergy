/**
 * Deterministik ön boyutlandırma motoru.
 * Yapay zekâ yalnızca serbest metni alanlara dönüştürür; sayısal hesaplar
 * daima bu dosyada, `assumptions.ts` içindeki onaylanabilir değerlerle yapılır.
 */
import { sizingAssumptions as A, ASSUMPTIONS_APPROVED, usableFractionRange } from "./assumptions";
import type { Locale } from "@/i18n/config";
import { engineText, type EngineText } from "./text";
import type { AnalysisResult, CompanyReport, ComponentLine, CustomerReport, Issue, ProjectInput } from "./types";
import { environmentLabels, pos, num, fmtW, fmtWh, summarizeLoads, inverterContext, type LoadSummary } from "./common";

export { useCaseLabels, environmentLabels, chargeSourceLabels, emptyInput, summarizeLoads, fmtWh, inverterContext } from "./common";

/** Yüzde biçimi: Türkçe "%80", İngilizce "80%", Almanca "80 %" */
const pctL = (x: number, locale: Locale = "tr") => { const v = Math.round(x * 100); return locale === "tr" ? `%${v}` : locale === "de" ? `${v} %` : `${v}%`; };
const pct = (x: number) => pctL(x);
const dec = (x: number, locale: Locale) => (locale === "en" ? String(x) : String(x).replace(".", ","));
/** Pay katsayısı (inverter sürekli gücü için) — geçici varsayım */
const INVERTER_CONTINUOUS_MARGIN = 1.25;

type Chem = "LFP" | "NMC";

function pickChemistry(input: ProjectInput, T: EngineText): { chem: Chem; label: string; note: string } {
  if (input.useCase === "micromobility" || input.weightCritical) return { chem: "NMC", label: T.chem.nmcLabel, note: T.chem.nmcNote };
  if (input.useCase === "defense") return { chem: "LFP", label: T.chem.defLabel, note: T.chem.defNote };
  return { chem: "LFP", label: T.chem.lfpLabel, note: T.chem.lfpNote };
}

function tempFactor(tempMin: number | null) {
  if (!num(tempMin)) return 1;
  for (const band of A.temperatureFactor.value) if (tempMin < band.below) return band.factor;
  return 1;
}

function resolveVoltage(input: ProjectInput, peakW: number | null, chem: Chem, T: EngineText, W: (w: number) => string) {
  const map: Record<string, { label: string; value: number }> = {
    "12": { label: "12 V", value: chem === "LFP" ? 12.8 : 11.1 },
    "24": { label: "24 V", value: chem === "LFP" ? 25.6 : 25.2 },
    "36": { label: "36 V", value: chem === "LFP" ? 38.4 : 36 },
    "48": { label: "48 V", value: chem === "LFP" ? 51.2 : 50.4 },
  };
  if (input.voltage in map) return { ...map[input.voltage], source: "user" as const, note: T.volt.user };
  if (input.voltage === "other" && pos(input.customVoltage)) {
    return { label: `${input.customVoltage} V`, value: input.customVoltage, source: "user" as const, note: T.volt.userCustom };
  }
  if (input.voltage === "hv") {
    return { label: T.volt.hvLabel, value: null, source: "user" as const, note: T.volt.hvNote };
  }
  if (input.useCase === "micromobility") {
    return { label: T.volt.mmLabel, value: null, source: "pending" as const, note: T.volt.mmNote };
  }
  if (!peakW) return { label: T.volt.pendingLabel, value: null, source: "pending" as const, note: T.volt.pendingNote };
  const band = A.voltageBands.find((b) => peakW <= b.maxPeakW);
  if (band) {
    return { label: band.label, value: band.value, source: "suggested" as const, note: T.volt.band(W(peakW)) };
  }
  return { label: T.volt.hvArchLabel, value: null, source: "suggested" as const, note: T.volt.hvArch(W(peakW)) };
}

export function detectIssues(input: ProjectInput, loads: LoadSummary = summarizeLoads(input), locale: Locale = "tr"): Issue[] {
  const T = engineText[locale];
  const I = T.issue;
  const W = (w: number) => fmtW(w, locale);
  const issues: Issue[] = [];
  const add = (i: Issue) => issues.push(i);
  const inv = inverterContext(input);

  if (!input.useCase) add({ id: "usecase", level: "missing", field: "useCase", message: I.usecase[0], question: I.usecase[1] });
  if (!loads.continuousW && !loads.dailyWh) {
    add({ id: "loads", level: "missing", field: "loads", message: I.loads[0], question: I.loads[1] });
  }
  if (loads.loadsMissingHours > 0) {
    add({ id: "hours", level: "missing", field: "loads", message: I.hours[0](String(loads.loadsMissingHours)), question: I.hours[1] });
  }
  if (!pos(input.runtimeHours) && !loads.dailyWh) {
    add({ id: "runtime", level: "missing", field: "runtimeHours", message: I.runtime[0], question: I.runtime[1] });
  }
  if (input.voltage === "unknown" && input.useCase === "micromobility") {
    add({ id: "mm-voltage", level: "missing", field: "voltage", message: I.mmVoltage[0], question: I.mmVoltage[1] });
  }
  if (input.voltage === "other" && !pos(input.customVoltage)) {
    add({ id: "custom-voltage", level: "missing", field: "voltage", message: I.customVoltage[0], question: I.customVoltage[1] });
  }
  if (!num(input.tempMin) || !num(input.tempMax)) {
    add({ id: "temp", level: "missing", field: "temp", message: I.temp[0], question: I.temp[1] });
  }
  if (!input.environment) add({ id: "env", level: "missing", field: "environment", message: I.env[0], question: I.env[1] });
  if (!input.chargeSources.length) add({ id: "charge", level: "missing", field: "chargeSources", message: I.charge[0], question: I.charge[1] });
  // İnverter gücü yalnızca kullanıcının verdiği eşzamanlı güçten belirlenir; günlük enerjiden türetilmez
  if (inv !== "none" && !loads.continuousW && loads.dailyWh) {
    add({
      id: "inverter-power",
      level: inv === "required" ? "missing" : "warning",
      field: "loads",
      message: I.inverterPower[0],
      question: inv === "required" ? I.inverterPower[1] : undefined,
    });
  }

  if (num(input.tempMin) && num(input.tempMax) && input.tempMin > input.tempMax) {
    add({ id: "temp-order", level: "conflict", field: "temp", message: I.tempOrder[0], question: I.tempOrder[1] });
  }
  if (pos(input.peakPowerW) && loads.continuousW && input.peakPowerW < loads.continuousW) {
    add({ id: "peak-lt", level: "conflict", field: "peakPowerW", message: I.peakLt[0](W(input.peakPowerW), W(loads.continuousW)), question: I.peakLt[1] });
  }
  if (input.voltage === "12" && loads.peakW && loads.peakW > 2000) {
    add({ id: "12v-high", level: "conflict", field: "voltage", message: I.v12High[0](W(loads.peakW)), question: I.v12High[1] });
  }
  if (num(input.tempMin) && input.tempMin < 0) {
    add({ id: "cold", level: "warning", message: I.cold });
  }
  if (input.useCase === "micromobility" && loads.dailyWh && loads.dailyWh > 3000) {
    add({ id: "mm-large", level: "warning", message: I.mmLarge });
  }
  if (input.useCase === "defense") add({ id: "defense", level: "review", message: I.defense });
  if (input.voltage === "hv") add({ id: "hv", level: "review", message: I.hv });
  return issues;
}

/**
 * @param locale Müşteri raporu ve uyarıların dili. Şirket içi mühendislik raporu her
 *               zaman Türkçe üretilir (iç ekip dili) — farklı dilde istenirse ayrıca TR hesaplanır.
 */
export function analyzeProject(input: ProjectInput, now = new Date(), locale: Locale = "tr"): AnalysisResult {
  if (locale !== "tr") {
    const local = analyzeProjectIn(input, now, locale);
    return { ...local, company: analyzeProjectIn(input, now, "tr").company };
  }
  return analyzeProjectIn(input, now, "tr");
}

function analyzeProjectIn(input: ProjectInput, now: Date, locale: Locale): AnalysisResult {
  const T = engineText[locale];
  const W = (w: number) => fmtW(w, locale);
  const WH = (wh: number) => fmtWh(wh, locale);
  const P = (x: number) => pctL(x, locale);
  const loads = summarizeLoads(input);
  const issues = detectIssues(input, loads, locale);
  const chem = pickChemistry(input, T);
  const voltage = resolveVoltage(input, loads.peakW, chem.chem, T, W);
  const inv = inverterContext(input);

  // 1) Yüke ulaşması gereken enerji
  const autonomy = pos(input.autonomyDays) ? input.autonomyDays : 1;
  const runtimeWh = loads.continuousW && pos(input.runtimeHours) ? loads.continuousW * input.runtimeHours : null;
  const dailyBasedWh = loads.dailyWh ? loads.dailyWh * autonomy : null;
  const needWh = Math.max(runtimeWh ?? 0, dailyBasedWh ?? 0) || null;

  // 2) Kayıplar (DoD'den AYRI): batarya deşarj verimi × DC dağıtım × (varsa) inverter
  const etaBatt = A.batteryDischargeEfficiency.value;
  const etaWire = A.dcWiringEfficiency.value;
  const etaInv = inv === "none" ? 1 : A.inverterEfficiency.value;
  const eff = etaBatt * etaWire * etaInv;
  const tf = tempFactor(input.tempMin);

  // 3) Bataryadan çekilmesi gereken KULLANILABİLİR enerji
  const usableWh = needWh ? needWh / (eff * tf) : null;

  // 4) NOMİNAL kapasite = kullanılabilir enerji / kullanılabilir oran (DoD). Ürün bilinmiyorsa aralık verilir.
  const dodRange = usableFractionRange();
  const aging = A.agingReserve.value;
  const lowWh = usableWh ? (usableWh / dodRange.high) * aging : null;
  const highWh = usableWh ? (usableWh / dodRange.low) * aging : null;

  const peakCurrent = loads.peakW && voltage.value ? loads.peakW / voltage.value : null;
  if (peakCurrent && peakCurrent > A.highCurrentA) {
    issues.push({ id: "high-current", level: "review", message: T.issue.highCurrent(loads.peakEstimated, String(Math.round(peakCurrent))) });
  }
  if (highWh && highWh > A.reviewEnergyWh) {
    issues.push({ id: "large", level: "review", message: T.issue.large(WH(highWh)) });
  }
  if (input.weightCritical && highWh && highWh > 10000) {
    issues.push({ id: "weight", level: "warning", message: T.issue.weight });
  }

  const blocking = issues.filter((i) => i.level === "missing" || i.level === "conflict").length;
  const confidence: CustomerReport["confidence"] = !needWh ? "düşük" : blocking === 0 ? "yüksek" : blocking <= 2 ? "orta" : "düşük";
  const engineerReviewRequired = true; // Tüm öneriler üretim öncesi mühendis onayından geçer
  const useCaseLabel = input.useCase ? T.useCase[input.useCase] : T.notSpecified;

  // ── İnverter (yalnızca anlamlı mimarilerde) ─────────────
  let inverter: CustomerReport["recommended"]["inverter"] = null;
  if (inv !== "none") {
    const required = inv === "required";
    if (loads.continuousW) {
      const cont = loads.continuousW * INVERTER_CONTINUOUS_MARGIN;
      inverter = {
        required,
        basis: loads.peakEstimated ? "estimated" : "user",
        label: T.inv.cont(W(cont)),
        detail: (loads.peakEstimated ? T.inv.estimated : T.inv.user)(W(loads.continuousW), String(Math.round((INVERTER_CONTINUOUS_MARGIN - 1) * 100)), W(loads.peakW as number)),
      };
    } else {
      inverter = {
        required,
        basis: "missing",
        label: T.inv.missingLabel,
        detail: T.inv.missing,
      };
    }
    if (!required) inverter.detail = T.inv.optional(inverter.detail);
  }

  // ── Müşteri raporu ────────────────────────────────────────
  const summary: string[] = [`${T.sum.useCase(useCaseLabel)}${input.units > 1 ? T.sum.units(String(input.units)) : ""}`];
  if (loads.continuousW) summary.push(`${T.sum.cont(W(loads.continuousW))}${loads.peakW ? T.sum.peak(loads.peakEstimated, W(loads.peakW)) : ""}`);
  if (loads.dailyWh) summary.push(T.sum.daily(WH(loads.dailyWh)));
  if (pos(input.runtimeHours)) summary.push(T.sum.runtime(String(input.runtimeHours)));
  if (pos(input.autonomyDays)) summary.push(T.sum.autonomy(String(input.autonomyDays)));
  if (input.environment) {
    const t = num(input.tempMin) && num(input.tempMax) ? ` · ${input.tempMin}…${input.tempMax} °C` : "";
    summary.push(T.sum.env(`${T.env[input.environment]}${t}`));
  }
  if (input.chargeSources.length) summary.push(T.sum.charge(input.chargeSources.map((c) => T.charge[c]).join(", ")));

  const eq = (k: keyof EngineText["eq"]) => ({ name: T.eq[k][0], reason: T.eq[k][1] });
  const equipment: CustomerReport["recommended"]["equipment"] = [eq("bms"), eq("protect")];
  if (inv === "required") equipment.push(eq("inverter"));
  if (inv === "possible") equipment.push(eq("inverterMaybe"));
  if (input.chargeSources.includes("solar")) equipment.push(eq("mppt"));
  if (input.chargeSources.includes("grid") || input.chargeSources.includes("generator")) equipment.push(eq("charger"));
  if (input.chargeSources.includes("vehicle")) equipment.push(eq("dcdc"));
  if (num(input.tempMin) && input.tempMin < 0) equipment.push(eq("heat"));
  if (input.environment && input.environment !== "indoor") equipment.push(eq("enclosure"));
  equipment.push(eq("monitor"));

  const rationale: string[] = [chem.note, voltage.note];
  if (usableWh && lowWh && highWh) {
    rationale.push(T.why.energy(WH(needWh as number), tf < 1, WH(usableWh)));
    rationale.push(dodRange.fromProduct ? T.why.product(P(dodRange.low)) : T.why.range(P(dodRange.high), P(dodRange.low)));
  }
  if (runtimeWh && dailyBasedWh) rationale.push(T.why.max);

  const assumptionSources: CustomerReport["assumptionSources"] = [
    dodRange.fromProduct && A.productUsableFraction
      ? { label: T.asrc.dodProduct, value: P(dodRange.low), status: A.productUsableFraction.status, source: locale === "tr" ? A.productUsableFraction.source : T.src.product }
      : { label: T.asrc.dod, value: `${P(dodRange.low)} – ${P(dodRange.high)}`, status: "kaynaklı", source: locale === "tr" ? `${A.designDod.conservative.source}; ${A.designDod.typical.source}` : T.src.dod },
    { label: T.asrc.battEff, value: P(etaBatt), status: A.batteryDischargeEfficiency.status, source: locale === "tr" ? A.batteryDischargeEfficiency.source : T.src.battEff },
    { label: T.asrc.dcEff, value: P(etaWire), status: A.dcWiringEfficiency.status, source: locale === "tr" ? A.dcWiringEfficiency.source : T.src.dcEff },
  ];
  if (inv !== "none") assumptionSources.push({ label: T.asrc.invEff, value: P(etaInv), status: A.inverterEfficiency.status, source: locale === "tr" ? A.inverterEfficiency.source : T.src.invEff });
  if (tf < 1) assumptionSources.push({ label: T.asrc.tempK, value: dec(tf, locale), status: A.temperatureFactor.status, source: locale === "tr" ? A.temperatureFactor.source : T.src.temp });
  if (loads.peakEstimated) assumptionSources.push({ label: T.asrc.peakEst, value: T.asrc.peakEstVal(dec(A.defaultPeakFactor.value, locale)), status: A.defaultPeakFactor.status, source: locale === "tr" ? A.defaultPeakFactor.source : T.src.peak });
  if (inverter && inverter.basis !== "missing") assumptionSources.push({ label: T.asrc.invMargin, value: P(INVERTER_CONTINUOUS_MARGIN - 1), status: "geçici varsayım", source: T.asrc.invMarginSrc });

  const assumptions: string[] = [
    T.asm.separate,
    T.asm.eff(P(eff), P(etaBatt), P(etaWire), inv !== "none" ? P(etaInv) : null),
    aging === 1 ? T.asm.noAging : T.asm.aging(String(aging)),
  ];
  if (input.loadMode === "list") assumptions.push(T.asm.simultaneous);
  if (!pos(input.autonomyDays) && loads.dailyWh) assumptions.push(T.asm.autonomy1);
  if (inv === "possible") assumptions.push(T.asm.invLoss);

  const toVerify = issues.filter((i) => i.level !== "review").map((i) => i.message);
  if (!dodRange.fromProduct) toVerify.push(T.verify.product);
  toVerify.push(T.verify.cells);
  if (!ASSUMPTIONS_APPROVED) toVerify.push(T.verify.provisional);

  const customer: CustomerReport = {
    generatedAt: now.toISOString(),
    confidence,
    summary,
    useCaseLabel,
    recommended: {
      technology: chem.label,
      technologyNote: chem.note,
      voltage: voltage.label,
      voltageNote: voltage.note,
      usableEnergy: usableWh ? WH(usableWh) : T.rec.pending,
      capacityRange: lowWh && highWh ? (Math.abs(highWh - lowWh) < 1 ? WH(lowWh) : `${WH(lowWh)} – ${WH(highWh)}`) : T.rec.pending,
      capacityNote: lowWh && highWh
        ? T.rec.capNote(voltage.value ? T.rec.ahRange(voltage.label, String(Math.ceil(lowWh / voltage.value)), String(Math.ceil(highWh / voltage.value))) : null)
        : T.rec.capPending,
      powerNote: loads.continuousW ? T.rec.power(W(loads.continuousW), loads.peakW ? W(loads.peakW) : null, loads.peakEstimated) : T.rec.powerPending,
      inverter,
      equipment,
    },
    rationale,
    assumptions,
    assumptionSources,
    toVerify,
    engineerReviewRequired,
    disclaimer: T.disclaimer,
  };

  // ── Şirket içi mühendislik raporu (müşteriye gösterilmez) ──
  const cell = A.cells[chem.chem];
  const packDraft: CompanyReport["packDraft"] = [];
  const components: ComponentLine[] = [];
  let series: number | null = null;
  let parallel: number | null = null;
  if (voltage.value && highWh) {
    series = Math.max(1, Math.round(voltage.value / cell.nominalV));
    const packV = series * cell.nominalV;
    const ahNeed = highWh / packV;
    parallel = Math.max(1, Math.ceil(ahNeed / cell.ah));
    const packWh = series * parallel * cell.nominalV * cell.ah;
    packDraft.push(
      { label: "Hücre varsayımı", value: `${cell.label} · ${cell.nominalV} V / ${cell.ah} Ah` },
      { label: "Taslak dizilim (üst sınır için)", value: `${series}S${parallel}P (${series * parallel} hücre)` },
      { label: "Paket nominal gerilim", value: `${packV.toFixed(1)} V` },
      { label: "Paket nominal enerji", value: fmtWh(packWh) },
      { label: "Paket kullanılabilir enerji", value: `${fmtWh(packWh * dodRange.low)} (${pct(dodRange.low)} DoD ile)` },
      { label: "Gerekli kapasite (üst)", value: `${Math.ceil(ahNeed)} Ah` },
    );
  } else {
    packDraft.push({ label: "Taslak dizilim", value: "Gerilim veya enerji bilgisi eksik — hesaplanmadı" });
  }

  const minPackV = series ? series * cell.minV : voltage.value;
  const contA = loads.continuousW && minPackV ? loads.continuousW / (eff * minPackV) : null;
  const peakA = loads.peakW && minPackV ? loads.peakW / (eff * minPackV) : null;
  const units = Math.max(1, input.units || 1);

  components.push({
    item: "Hücre",
    qty: series && parallel ? `${series * parallel * units} adet` : "—",
    requirement: `${cell.label}; nihai hücre seçimi tedarik ve veri sayfasına göre`,
    status: series ? "taslak" : "veri yok",
  });
  components.push({
    item: "BMS",
    qty: `${units} adet`,
    requirement: contA ? `${series ?? "?"}S, sürekli ≥ ${Math.ceil(contA * A.protectionMargin)} A, tepe ≥ ${Math.ceil(peakA ?? contA)} A${loads.peakEstimated ? " (tepe tahmini)" : ""}; sıcaklık sensörlü` : "Eşzamanlı güç bilgisi eksik",
    status: contA ? "doğrulanmalı" : "veri yok",
  });
  if (inverter) components.push({
    item: "İnverter",
    qty: inv === "required" ? `${units} adet` : "Gerekirse",
    requirement: loads.continuousW
      ? `Sürekli ≥ ${fmtW(loads.continuousW * INVERTER_CONTINUOUS_MARGIN)}, kalkış ≥ ${fmtW(loads.peakW ?? loads.continuousW)}${loads.peakEstimated ? " (TAHMİN — doğrulanmalı)" : ""}; DC giriş ${voltage.label}`
      : "Eşzamanlı güç verilmedi — günlük enerjiden türetilmedi",
    status: loads.continuousW ? "doğrulanmalı" : "veri yok",
  });
  if (input.chargeSources.includes("solar")) components.push({ item: "MPPT şarj kontrolü", qty: `${units} adet`, requirement: "Panel dizisi bilgisi gerekli (Voc / Isc)", status: "veri yok" });
  if (input.chargeSources.includes("grid") || input.chargeSources.includes("generator")) components.push({ item: "Şarj cihazı", qty: `${units} adet`, requirement: `${chem.chem} şarj profili, ${voltage.label}`, status: "doğrulanmalı" });
  if (input.chargeSources.includes("vehicle")) components.push({ item: "DC-DC şarj", qty: `${units} adet`, requirement: "Alternatör gerilimi ve akım sınırı doğrulanmalı", status: "doğrulanmalı" });
  components.push({
    item: "Kablo / konnektör",
    qty: "Set",
    requirement: contA ? `Tasarım akımı ≈ ${Math.ceil(contA * A.protectionMargin)} A; kesit ve uzunluk montaj planına göre hesaplanacak` : "Akım bilgisi eksik",
    status: contA ? "doğrulanmalı" : "veri yok",
  });
  components.push({
    item: "Koruma (sigorta, ayırıcı)",
    qty: "Set",
    requirement: contA ? `Ana sigorta ≈ ${Math.ceil(contA * A.protectionMargin)} A sınıfı; kısa devre akımına göre doğrulanacak` : "Akım bilgisi eksik",
    status: contA ? "doğrulanmalı" : "veri yok",
  });
  components.push({
    item: "Muhafaza",
    qty: `${units} adet`,
    requirement: [
      input.environment ? environmentLabels[input.environment] : "Ortam belirtilmedi",
      input.vibration ? "titreşim dayanımı" : null,
      num(input.tempMin) && input.tempMin < 0 ? "ısıtıcı" : null,
      input.spaceNote ? `alan: ${input.spaceNote}` : null,
    ].filter(Boolean).join(" · "),
    status: "taslak",
  });

  const company: CompanyReport = {
    generatedAt: now.toISOString(),
    reviewStatus: "Mühendis incelemesi bekliyor",
    inputsUsed: [
      { label: "Kullanım alanı", value: useCaseLabel },
      { label: "Yük giriş yöntemi", value: input.loadMode === "list" ? `Liste (${input.loads.length} kalem)` : "Doğrudan değer" },
      { label: "Sürekli güç", value: loads.continuousW ? fmtW(loads.continuousW) : "—" },
      { label: "Tepe güç", value: loads.peakW ? `${fmtW(loads.peakW)}${loads.peakEstimated ? " (tahmini)" : ""}` : "—" },
      { label: "Günlük enerji", value: loads.dailyWh ? fmtWh(loads.dailyWh) : "—" },
      { label: "Çalışma süresi", value: pos(input.runtimeHours) ? `${input.runtimeHours} sa` : "—" },
      { label: "Otonomi", value: pos(input.autonomyDays) ? `${input.autonomyDays} gün` : "—" },
      { label: "Gerilim tercihi", value: input.voltage === "other" ? `${input.customVoltage ?? "?"} V` : input.voltage },
      { label: "AC yük / inverter bağlamı", value: `${input.acLoads} / ${inv}` },
      { label: "Sıcaklık", value: num(input.tempMin) && num(input.tempMax) ? `${input.tempMin}…${input.tempMax} °C` : "—" },
      { label: "Titreşim / ağırlık kritik", value: `${input.vibration ? "evet" : "hayır"} / ${input.weightCritical ? "evet" : "hayır"}` },
      { label: "Adet", value: String(units) },
    ],
    calculations: [
      { label: "Yük enerji ihtiyacı (E)", value: needWh ? fmtWh(needWh) : "—", formula: "max(P_sürekli × t_çalışma, E_günlük × otonomi)" },
      { label: "Deşarj yolu verimi (η)", value: eff.toFixed(3), formula: inv !== "none" ? "η_batarya × η_DC × η_inverter" : "η_batarya × η_DC" },
      { label: "Sıcaklık katsayısı (k_T)", value: String(tf) },
      { label: "Kullanılabilir enerji ihtiyacı", value: usableWh ? fmtWh(usableWh) : "—", formula: "E / (η × k_T)" },
      { label: "Kullanılabilir / nominal oranı", value: dodRange.fromProduct ? String(dodRange.low) : `${dodRange.low} – ${dodRange.high}` },
      { label: "Nominal kapasite (alt)", value: lowWh ? fmtWh(lowWh) : "—", formula: `E_kullanılabilir / ${dodRange.high}${aging !== 1 ? ` × ${aging}` : ""}` },
      { label: "Nominal kapasite (üst)", value: highWh ? fmtWh(highWh) : "—", formula: `E_kullanılabilir / ${dodRange.low}${aging !== 1 ? ` × ${aging}` : ""}` },
      { label: "Sürekli akım (min. gerilimde)", value: contA ? `${contA.toFixed(1)} A` : "—", formula: "P / (η × V_min)" },
      { label: "Tepe akım (min. gerilimde)", value: peakA ? `${peakA.toFixed(1)} A${loads.peakEstimated ? " (tahmin)" : ""}` : "—" },
    ],
    packDraft,
    components,
    assumptions: [
      ...assumptionSources.map((a) => `${a.label}: ${a.value} — ${a.status} (${a.source})`),
      ...assumptions,
      `Hücre değerleri tipik varsayımdır (${cell.label}); tedarikçi veri sayfasıyla değiştirilmelidir.`,
      ASSUMPTIONS_APPROVED ? "Varsayım seti mühendislikçe onaylıdır." : "Varsayım seti henüz mühendislik onayından geçmemiştir.",
    ],
    limits: [
      "Kablo kesiti, kısa devre akımı ve termal tasarım hesaplanmamıştır.",
      "Hücre çevrim ömrü ve yaşlanma modeli uygulanmamıştır; ömür sonu kapasite kriteri seçilmemiştir.",
      "Standart / sertifikasyon uygunluğu değerlendirilmemiştir.",
    ],
    missing: issues.filter((i) => i.level === "missing").map((i) => i.message),
    compatibility: [
      inverter ? "İnverter–BMS haberleşme uyumluluğu kontrol edilmeli." : "DC yük gerilim aralıkları paket gerilim aralığıyla karşılaştırılmalı.",
      input.useCase === "micromobility" ? "Kontrolcü düşük gerilim kesme değeri ile BMS ayarları eşleştirilmeli." : "Şarj kaynağının şarj profili kimyaya göre ayarlanmalı.",
    ],
    costNote: "Şirket içi maliyet verisi tanımlı değil — fiyat listesi / ERP entegrasyonu bekleniyor.",
    supplyNote: "Tedarik ve üretim notları mühendis incelemesinde eklenecek.",
    riskFlags: issues.filter((i) => i.level === "review" || i.level === "conflict").map((i) => i.message),
  };

  return { issues, customer, company };
}
