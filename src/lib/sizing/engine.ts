/**
 * Deterministik ön boyutlandırma motoru.
 * Yapay zekâ yalnızca serbest metni alanlara dönüştürür; sayısal hesaplar
 * daima bu dosyada, `assumptions.ts` içindeki onaylanabilir değerlerle yapılır.
 */
import { sizingAssumptions as A, ASSUMPTIONS_APPROVED, usableFractionRange } from "./assumptions";
import type { AnalysisResult, CompanyReport, ComponentLine, CustomerReport, Issue, ProjectInput } from "./types";
import { useCaseLabels, environmentLabels, chargeSourceLabels, pos, num, fmtW, fmtWh, summarizeLoads, inverterContext, type LoadSummary } from "./common";

export { useCaseLabels, environmentLabels, chargeSourceLabels, emptyInput, summarizeLoads, fmtWh, inverterContext } from "./common";

const pct = (x: number) => `%${Math.round(x * 100)}`;
/** Pay katsayısı (inverter sürekli gücü için) — geçici varsayım */
const INVERTER_CONTINUOUS_MARGIN = 1.25;

type Chem = "LFP" | "NMC";

function pickChemistry(input: ProjectInput): { chem: Chem; label: string; note: string } {
  if (input.useCase === "micromobility" || input.weightCritical) {
    return {
      chem: "NMC",
      label: "Li-ion (NMC) — alternatif: LFP",
      note: "Ağırlık ve hacim öncelikli olduğu için enerji yoğunluğu yüksek NMC öne çıkar; çevrim ömrü ve termal güvenlik önceliği varsa LFP de değerlendirilir.",
    };
  }
  if (input.useCase === "defense") {
    return {
      chem: "LFP",
      label: "Uygulamaya göre belirlenecek (LFP / NMC)",
      note: "Saha uygulamalarında kimya; sıcaklık aralığı, güvenlik şartnamesi ve ağırlık hedefine göre mühendislik ekibince seçilir. Ön hesapta LFP varsayılmıştır.",
    };
  }
  return {
    chem: "LFP",
    label: "LFP (LiFePO₄)",
    note: "Sabit ve yarı sabit uygulamalarda uzun çevrim ömrü ve termal kararlılığı nedeniyle LFP öne çıkar.",
  };
}

function tempFactor(tempMin: number | null) {
  if (!num(tempMin)) return 1;
  for (const band of A.temperatureFactor.value) if (tempMin < band.below) return band.factor;
  return 1;
}

function resolveVoltage(input: ProjectInput, peakW: number | null, chem: Chem) {
  const map: Record<string, { label: string; value: number }> = {
    "12": { label: "12 V", value: chem === "LFP" ? 12.8 : 11.1 },
    "24": { label: "24 V", value: chem === "LFP" ? 25.6 : 25.2 },
    "36": { label: "36 V", value: chem === "LFP" ? 38.4 : 36 },
    "48": { label: "48 V", value: chem === "LFP" ? 51.2 : 50.4 },
  };
  if (input.voltage in map) return { ...map[input.voltage], source: "user" as const, note: "Belirttiğiniz sistem gerilimi esas alınmıştır." };
  if (input.voltage === "other" && pos(input.customVoltage)) {
    return { label: `${input.customVoltage} V`, value: input.customVoltage, source: "user" as const, note: "Belirttiğiniz özel gerilim esas alınmıştır." };
  }
  if (input.voltage === "hv") {
    return { label: "Yüksek gerilim (> 60 V DC)", value: null, source: "user" as const, note: "Yüksek gerilim mimarileri ek güvenlik gereksinimleri içerir ve mühendis değerlendirmesi gerektirir." };
  }
  if (input.useCase === "micromobility") {
    return { label: "Motor kontrolcüsüne göre", value: null, source: "pending" as const, note: "Mikromobilitede gerilim, motor ve kontrolcünün çalışma aralığına göre belirlenir." };
  }
  if (!peakW) return { label: "Yük bilgisi tamamlanınca belirlenecek", value: null, source: "pending" as const, note: "Gerilim önerisi için güç bilgisi gerekir." };
  const band = A.voltageBands.find((b) => peakW <= b.maxPeakW);
  if (band) {
    return { label: band.label, value: band.value, source: "suggested" as const, note: `Yaklaşık ${fmtW(peakW)} tepe güç için akımı makul seviyede tutan gerilim sınıfı önerilmiştir.` };
  }
  return { label: "Yüksek gerilim mimarisi", value: null, source: "suggested" as const, note: `${fmtW(peakW)} üzerindeki güçlerde yüksek gerilim mimarisi değerlendirilir; mühendis incelemesi gerekir.` };
}

export function detectIssues(input: ProjectInput, loads: LoadSummary = summarizeLoads(input)): Issue[] {
  const issues: Issue[] = [];
  const add = (i: Issue) => issues.push(i);
  const inv = inverterContext(input);

  if (!input.useCase) add({ id: "usecase", level: "missing", field: "useCase", message: "Kullanım alanı seçilmedi.", question: "Batarya hangi uygulamada kullanılacak?" });
  if (!loads.continuousW && !loads.dailyWh) {
    add({ id: "loads", level: "missing", field: "loads", message: "Yük veya güç bilgisi yok.", question: "Beslemek istediğiniz cihazlar ve yaklaşık güçleri (W) nedir?" });
  }
  if (loads.loadsMissingHours > 0) {
    add({ id: "hours", level: "missing", field: "loads", message: `${loads.loadsMissingHours} yük için günlük çalışma süresi girilmedi.`, question: "Bu cihazlar günde kaç saat çalışıyor?" });
  }
  if (!pos(input.runtimeHours) && !loads.dailyWh) {
    add({ id: "runtime", level: "missing", field: "runtimeHours", message: "Çalışma süresi veya günlük enerji ihtiyacı belirtilmedi.", question: "Sistem şarj olmadan kaç saat çalışmalı?" });
  }
  if (input.voltage === "unknown" && input.useCase === "micromobility") {
    add({ id: "mm-voltage", level: "missing", field: "voltage", message: "Mikromobilite için sistem gerilimi gerekli.", question: "Motor/kontrolcünüz kaç volt ile çalışıyor?" });
  }
  if (input.voltage === "other" && !pos(input.customVoltage)) {
    add({ id: "custom-voltage", level: "missing", field: "voltage", message: "Özel gerilim değeri girilmedi.", question: "Hedef sistem gerilimi kaç volt?" });
  }
  if (!num(input.tempMin) || !num(input.tempMax)) {
    add({ id: "temp", level: "missing", field: "temp", message: "Çalışma sıcaklık aralığı eksik.", question: "Batarya en düşük ve en yüksek kaç °C ortamda çalışacak?" });
  }
  if (!input.environment) add({ id: "env", level: "missing", field: "environment", message: "Kullanım ortamı seçilmedi.", question: "Batarya iç mekânda mı, dış mekânda mı, araç üzerinde mi kullanılacak?" });
  if (!input.chargeSources.length) add({ id: "charge", level: "missing", field: "chargeSources", message: "Şarj kaynağı belirtilmedi.", question: "Batarya hangi kaynaktan şarj edilecek?" });
  // İnverter gücü yalnızca kullanıcının verdiği eşzamanlı güçten belirlenir; günlük enerjiden türetilmez
  if (inv !== "none" && !loads.continuousW && loads.dailyWh) {
    add({
      id: "inverter-power",
      level: inv === "required" ? "missing" : "warning",
      field: "loads",
      message: "İnverter gücü için aynı anda çalışacak yüklerin toplam gücü gerekiyor; günlük enerji tüketiminden inverter gücü türetilmez.",
      question: inv === "required" ? "Aynı anda çalışacak cihazların toplam gücü (W) ve en yüksek kalkış gücü nedir?" : undefined,
    });
  }

  if (num(input.tempMin) && num(input.tempMax) && input.tempMin > input.tempMax) {
    add({ id: "temp-order", level: "conflict", field: "temp", message: "En düşük sıcaklık en yüksek sıcaklıktan büyük girilmiş.", question: "Sıcaklık değerlerini kontrol eder misiniz?" });
  }
  if (pos(input.peakPowerW) && loads.continuousW && input.peakPowerW < loads.continuousW) {
    add({ id: "peak-lt", level: "conflict", field: "peakPowerW", message: `Tepe güç (${fmtW(input.peakPowerW)}) sürekli güçten (${fmtW(loads.continuousW)}) düşük görünüyor.`, question: "Tepe gücü kalkış anındaki en yüksek güç olarak kontrol eder misiniz?" });
  }
  if (input.voltage === "12" && loads.peakW && loads.peakW > 2000) {
    add({ id: "12v-high", level: "conflict", field: "voltage", message: `12 V sistemde ${fmtW(loads.peakW)} tepe güç çok yüksek akım gerektirir.`, question: "Daha yüksek bir sistem gerilimi (24 / 48 V) kullanılabilir mi?" });
  }
  if (num(input.tempMin) && input.tempMin < 0) {
    add({ id: "cold", level: "warning", message: "Donma noktası altındaki ortamlarda şarj için ısıtma veya sıcaklık kontrollü şarj gerekebilir." });
  }
  if (input.useCase === "micromobility" && loads.dailyWh && loads.dailyWh > 3000) {
    add({ id: "mm-large", level: "warning", message: "Girilen enerji ihtiyacı tipik mikromobilite paketlerinin üzerinde; değerleri kontrol edin." });
  }
  if (input.useCase === "defense") add({ id: "defense", level: "review", message: "Savunma / saha uygulamaları her durumda mühendis incelemesine yönlendirilir." });
  if (input.voltage === "hv") add({ id: "hv", level: "review", message: "Yüksek gerilim mimarisi mühendis incelemesi gerektirir." });
  return issues;
}

export function analyzeProject(input: ProjectInput, now = new Date()): AnalysisResult {
  const loads = summarizeLoads(input);
  const issues = detectIssues(input, loads);
  const chem = pickChemistry(input);
  const voltage = resolveVoltage(input, loads.peakW, chem.chem);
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
    issues.push({ id: "high-current", level: "review", message: `${loads.peakEstimated ? "Tahmini" : "Hesaplanan"} tepe akım yaklaşık ${Math.round(peakCurrent)} A; kablo, koruma ve BMS seçimi mühendis değerlendirmesi gerektirir.` });
  }
  if (highWh && highWh > A.reviewEnergyWh) {
    issues.push({ id: "large", level: "review", message: `Tahmini nominal kapasite ${fmtWh(highWh)} üzerinde; büyük sistemler mühendis incelemesine yönlendirilir.` });
  }
  if (input.weightCritical && highWh && highWh > 10000) {
    issues.push({ id: "weight", level: "warning", message: "Ağırlık kritik belirtilmiş ancak kapasite ihtiyacı yüksek; hedef ağırlık sınırını paylaşmanız önerilir." });
  }

  const blocking = issues.filter((i) => i.level === "missing" || i.level === "conflict").length;
  const confidence: CustomerReport["confidence"] = !needWh ? "düşük" : blocking === 0 ? "yüksek" : blocking <= 2 ? "orta" : "düşük";
  const engineerReviewRequired = true; // Tüm öneriler üretim öncesi mühendis onayından geçer
  const useCaseLabel = input.useCase ? useCaseLabels[input.useCase] : "Belirtilmedi";

  // ── İnverter (yalnızca anlamlı mimarilerde) ─────────────
  let inverter: CustomerReport["recommended"]["inverter"] = null;
  if (inv !== "none") {
    const required = inv === "required";
    if (loads.continuousW) {
      const cont = loads.continuousW * INVERTER_CONTINUOUS_MARGIN;
      inverter = {
        required,
        basis: loads.peakEstimated ? "estimated" : "user",
        label: `Sürekli ≥ ${fmtW(cont)}`,
        detail: loads.peakEstimated
          ? `Verdiğiniz ${fmtW(loads.continuousW)} eşzamanlı güce %${Math.round((INVERTER_CONTINUOUS_MARGIN - 1) * 100)} pay eklenmiştir (varsayım). Kalkış gücü verilmediği için ${fmtW(loads.peakW as number)} tepe değeri yalnızca TAHMİNDİR; motor, kompresör ve pompa gibi yüklerin kalkış akımıyla doğrulanmalıdır.`
          : `Verdiğiniz ${fmtW(loads.continuousW)} eşzamanlı güce %${Math.round((INVERTER_CONTINUOUS_MARGIN - 1) * 100)} pay eklenmiştir (varsayım); kalkış için verdiğiniz ${fmtW(loads.peakW as number)} tepe gücü karşılanmalıdır.`,
      };
    } else {
      inverter = {
        required,
        basis: "missing",
        label: "Güç bilgisi gerekli",
        detail: "Aynı anda çalışacak yüklerin toplam gücü verilmediği için inverter gücü hesaplanmadı. Günlük enerji tüketimi (Wh) inverter gücünü belirlemez; eşzamanlı yükler ve kalkış akımları gerekir.",
      };
    }
    if (!required) inverter.detail = `AC (230 V) cihaz beslenecekse gereklidir. ${inverter.detail}`;
  }

  // ── Müşteri raporu ────────────────────────────────────────
  const summary: string[] = [`Kullanım alanı: ${useCaseLabel}${input.units > 1 ? ` · ${input.units} adet sistem` : ""}`];
  if (loads.continuousW) summary.push(`Sürekli güç ihtiyacı: yaklaşık ${fmtW(loads.continuousW)}${loads.peakW ? ` · tepe güç ${loads.peakEstimated ? "(tahmini) " : ""}${fmtW(loads.peakW)}` : ""}`);
  if (loads.dailyWh) summary.push(`Günlük enerji tüketimi: yaklaşık ${fmtWh(loads.dailyWh)}`);
  if (pos(input.runtimeHours)) summary.push(`İstenen kesintisiz çalışma: ${input.runtimeHours} saat`);
  if (pos(input.autonomyDays)) summary.push(`Şarjsız otonomi: ${input.autonomyDays} gün`);
  if (input.environment) {
    const t = num(input.tempMin) && num(input.tempMax) ? ` · ${input.tempMin}…${input.tempMax} °C` : "";
    summary.push(`Ortam: ${environmentLabels[input.environment]}${t}`);
  }
  if (input.chargeSources.length) summary.push(`Şarj kaynağı: ${input.chargeSources.map((c) => chargeSourceLabels[c]).join(", ")}`);

  const equipment: CustomerReport["recommended"]["equipment"] = [
    { name: "Batarya yönetim sistemi (BMS)", reason: "Hücre dengesi, akım ve sıcaklık koruması için her sistemde gereklidir." },
    { name: "Koruma ve ayırma elemanları", reason: "Sigorta ve ana ayırıcı ile kısa devre ve bakım güvenliği sağlanır." },
  ];
  if (inv === "required") equipment.push({ name: "İnverter", reason: "AC (230 V) cihazları beslemek için DC gerilimi AC'ye dönüştürür." });
  if (inv === "possible") equipment.push({ name: "İnverter (gerekebilir)", reason: "AC cihaz beslenecekse gereklidir; yük türü netleşince belirlenecek." });
  if (input.chargeSources.includes("solar")) equipment.push({ name: "MPPT şarj kontrol cihazı", reason: "Güneş panellerinden bataryayı verimli ve güvenli şarj eder." });
  if (input.chargeSources.includes("grid") || input.chargeSources.includes("generator")) equipment.push({ name: "Şarj cihazı", reason: "Şebeke veya jeneratörden kimyaya uygun şarj profili sağlar." });
  if (input.chargeSources.includes("vehicle")) equipment.push({ name: "DC-DC şarj dönüştürücü", reason: "Araç alternatöründen kontrollü şarj için kullanılır." });
  if (num(input.tempMin) && input.tempMin < 0) equipment.push({ name: "Isıtma / sıcaklık kontrollü şarj", reason: "Donma noktası altında güvenli şarj için gerekebilir." });
  if (input.environment && input.environment !== "indoor") equipment.push({ name: "Ortama uygun muhafaza", reason: "Toz, nem ve titreşime karşı uygun koruma sınıfı seçilir." });
  equipment.push({ name: "İzleme (ekran veya uygulama)", reason: "Şarj durumu ve sistem sağlığını takip etmeyi sağlar." });

  const rationale: string[] = [chem.note, voltage.note];
  if (usableWh && lowWh && highWh) {
    rationale.push(`Yüklerin ihtiyacı olan ${fmtWh(needWh as number)}, dönüşüm kayıpları${tf < 1 ? " ve düşük sıcaklık" : ""} hesaba katılarak bataryadan çekilmesi gereken ${fmtWh(usableWh)} kullanılabilir enerjiye çevrilmiştir.`);
    rationale.push(dodRange.fromProduct
      ? `Nominal kapasite, seçilen ürünün beyan ettiği ${pct(dodRange.low)} kullanılabilir oranla hesaplanmıştır.`
      : `Ürün henüz seçilmediği için nominal kapasite tek bir değer yerine aralık olarak verilmiştir: kullanılabilir/nominal oranı ${pct(dodRange.high)} olan bir ürün için alt, ${pct(dodRange.low)} olan bir ürün için üst değer geçerlidir.`);
  }
  if (runtimeWh && dailyBasedWh) rationale.push("Çalışma süresi ve günlük tüketimden hesaplanan ihtiyaçlardan büyük olanı esas alınmıştır.");

  const assumptionSources: CustomerReport["assumptionSources"] = [
    dodRange.fromProduct && A.productUsableFraction
      ? { label: "Kullanılabilir / nominal oranı", value: pct(dodRange.low), status: A.productUsableFraction.status, source: A.productUsableFraction.source }
      : { label: "Kullanılabilir / nominal oranı (DoD)", value: `${pct(dodRange.low)} – ${pct(dodRange.high)}`, status: "kaynaklı", source: `${A.designDod.conservative.source}; ${A.designDod.typical.source}` },
    { label: "Batarya deşarj verimi", value: pct(etaBatt), status: A.batteryDischargeEfficiency.status, source: A.batteryDischargeEfficiency.source },
    { label: "DC dağıtım verimi", value: pct(etaWire), status: A.dcWiringEfficiency.status, source: A.dcWiringEfficiency.source },
  ];
  if (inv !== "none") assumptionSources.push({ label: "İnverter verimi", value: pct(etaInv), status: A.inverterEfficiency.status, source: A.inverterEfficiency.source });
  if (tf < 1) assumptionSources.push({ label: "Düşük sıcaklık katsayısı", value: String(tf).replace(".", ","), status: A.temperatureFactor.status, source: A.temperatureFactor.source });
  if (loads.peakEstimated) assumptionSources.push({ label: "Tepe güç tahmini", value: `sürekli × ${String(A.defaultPeakFactor.value).replace(".", ",")}`, status: A.defaultPeakFactor.status, source: A.defaultPeakFactor.source });
  if (inverter && inverter.basis !== "missing") assumptionSources.push({ label: "İnverter sürekli güç payı", value: `%${Math.round((INVERTER_CONTINUOUS_MARGIN - 1) * 100)}`, status: "geçici varsayım", source: "Eşzamanlılık ve sürekli çalışma koşulları netleşince inverter veri sayfasıyla belirlenecek" });

  const assumptions: string[] = [
    "Nominal kapasite, kullanılabilir enerji ve deşarj derinliği (DoD) ayrı ayrı hesaplanmıştır; verim kayıpları DoD'ye dahil değildir.",
    `Toplam deşarj yolu verimi: ${pct(eff)} (batarya ${pct(etaBatt)} × DC dağıtım ${pct(etaWire)}${inv !== "none" ? ` × inverter ${pct(etaInv)}` : ""})`,
    aging === 1 ? "Yaşlanma ve gelecekteki yük artışı payı eklenmemiştir; mühendis değerlendirmesinde belirlenecektir." : `Yaşlanma / büyüme payı: ×${aging}`,
  ];
  if (input.loadMode === "list") assumptions.push("Listelenen yüklerin aynı anda çalışabileceği varsayılmıştır.");
  if (!pos(input.autonomyDays) && loads.dailyWh) assumptions.push("Otonomi belirtilmediği için 1 gün varsayılmıştır.");
  if (inv === "possible") assumptions.push("AC yük durumu belirsiz olduğu için inverter kayıpları hesaba katılmıştır.");

  const toVerify = issues.filter((i) => i.level !== "review").map((i) => i.message);
  if (!dodRange.fromProduct) toVerify.push("Seçilecek ürünün veri sayfasındaki kullanılabilir enerji ve garanti koşullarındaki DoD sınırı ile nominal kapasite kesinleştirilecektir.");
  toVerify.push("Hücre seçimi, paket dizilimi ve koruma elemanları mühendislik ekibince belirlenecektir.");
  if (!ASSUMPTIONS_APPROVED) toVerify.push("“Geçici varsayım” olarak işaretli değerler şirket mühendislik onayı sürecindedir.");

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
      usableEnergy: usableWh ? fmtWh(usableWh) : "Bilgiler tamamlanınca hesaplanacak",
      capacityRange: lowWh && highWh ? (Math.abs(highWh - lowWh) < 1 ? fmtWh(lowWh) : `${fmtWh(lowWh)} – ${fmtWh(highWh)}`) : "Bilgiler tamamlanınca hesaplanacak",
      capacityNote: lowWh && highWh
        ? `Nominal (etiket) kapasite${voltage.value ? `; ${voltage.label} sistemde yaklaşık ${Math.ceil(lowWh / voltage.value)}–${Math.ceil(highWh / voltage.value)} Ah` : ""}. Kesin değer seçilecek ürünün kullanılabilir enerji beyanına bağlıdır.`
        : "Nominal kapasite, yük ve süre bilgisi tamamlanınca hesaplanır.",
      powerNote: loads.continuousW
        ? `Sistem yaklaşık ${fmtW(loads.continuousW)} sürekli${loads.peakW ? ` ve ${loads.peakEstimated ? "tahmini " : ""}${fmtW(loads.peakW)} tepe` : ""} gücü karşılayacak şekilde değerlendirilmelidir.`
        : "Eşzamanlı güç bilgisi verilmedi; sürekli ve tepe güç mühendis görüşmesinde netleştirilecek.",
      inverter,
      equipment,
    },
    rationale,
    assumptions,
    assumptionSources,
    toVerify,
    engineerReviewRequired,
    disclaimer:
      "Bu sonuç, girdiğiniz bilgilere dayanan bir ön değerlendirmedir; kesin bir mühendislik tasarımı değildir. Kapasite, gerilim, akım ve güvenlik değerleri üretim öncesinde Eisen Energy mühendisleri tarafından doğrulanır.",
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
