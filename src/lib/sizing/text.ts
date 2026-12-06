/**
 * Ön boyutlandırma motorunun MÜŞTERİYE görünen metinleri (tr / en / de).
 * Şirket içi mühendislik raporu bilinçli olarak Türkçe üretilir (iç ekip dili);
 * yalnızca müşteri raporu, uyarılar ve ek sorular müşterinin dilinde oluşturulur.
 */
import type { Locale } from "@/i18n/config";
import type { UseCase, Environment, ChargeSource } from "./types";
import type { AssumptionStatus } from "./assumptions";

type S = string;
type F1 = (a: S) => S;
type F2 = (a: S, b: S) => S;

export interface EngineText {
  useCase: Record<UseCase, S>;
  env: Record<Environment, S>;
  charge: Record<ChargeSource, S>;
  notSpecified: S;
  status: Record<AssumptionStatus, S>;
  confidence: Record<"düşük" | "orta" | "yüksek", S>;
  chem: { nmcLabel: S; nmcNote: S; defLabel: S; defNote: S; lfpLabel: S; lfpNote: S };
  volt: { user: S; userCustom: S; hvLabel: S; hvNote: S; mmLabel: S; mmNote: S; pendingLabel: S; pendingNote: S; band: F1; hvArchLabel: S; hvArch: F1 };
  issue: {
    usecase: [S, S]; loads: [S, S]; hours: [F1, S]; runtime: [S, S]; mmVoltage: [S, S]; customVoltage: [S, S]; temp: [S, S]; env: [S, S]; charge: [S, S];
    inverterPower: [S, S]; tempOrder: [S, S]; peakLt: [F2, S]; v12High: [F1, S]; cold: S; mmLarge: S; defense: S; hv: S;
    highCurrent: (estimated: boolean, a: S) => S; large: F1; weight: S;
  };
  inv: { cont: F1; estimated: (cont: S, margin: S, peak: S) => S; user: (cont: S, margin: S, peak: S) => S; missingLabel: S; missing: S; optional: F1 };
  sum: { useCase: F1; units: F1; cont: F1; peak: (estimated: boolean, p: S) => S; daily: F1; runtime: F1; autonomy: F1; env: F1; charge: F1 };
  eq: Record<"bms" | "protect" | "inverter" | "inverterMaybe" | "mppt" | "charger" | "dcdc" | "heat" | "enclosure" | "monitor", [S, S]>;
  why: { energy: (need: S, cold: boolean, usable: S) => S; product: F1; range: F2; max: S };
  asrc: { dodProduct: S; dod: S; battEff: S; dcEff: S; invEff: S; tempK: S; peakEst: S; peakEstVal: F1; invMargin: S; invMarginSrc: S };
  src: { dod: S; battEff: S; dcEff: S; invEff: S; temp: S; peak: S; product: S };
  asm: { separate: S; eff: (total: S, batt: S, dc: S, inv: S | null) => S; noAging: S; aging: F1; simultaneous: S; autonomy1: S; invLoss: S };
  verify: { product: S; cells: S; provisional: S };
  rec: { pending: S; capNote: (ah: S | null) => S; capPending: S; power: (cont: S, peak: S | null, estimated: boolean) => S; powerPending: S; ahRange: (v: S, lo: S, hi: S) => S };
  disclaimer: S;
}

const tr: EngineText = {
  useCase: { ess: "Enerji depolama / yedek güç", solar: "Güneş enerjisi depolama", "mobile-living": "Karavan / mobil yaşam", marine: "Denizcilik", micromobility: "Mikromobilite", industrial: "Endüstriyel ekipman", defense: "Savunma / saha uygulaması", other: "Diğer / özel uygulama" },
  env: { indoor: "İç mekân", outdoor: "Dış mekân", vehicle: "Araç üstü", marine: "Deniz ortamı", field: "Saha / arazi" },
  charge: { grid: "Şebeke", solar: "Güneş paneli", generator: "Jeneratör", vehicle: "Araç alternatörü", other: "Diğer" },
  notSpecified: "Belirtilmedi",
  status: { "kaynaklı": "kaynaklı", "türetilmiş": "türetilmiş", "geçici varsayım": "geçici varsayım" },
  confidence: { "düşük": "düşük", orta: "orta", "yüksek": "yüksek" },
  chem: {
    nmcLabel: "Li-ion (NMC) — alternatif: LFP",
    nmcNote: "Ağırlık ve hacim öncelikli olduğu için enerji yoğunluğu yüksek NMC öne çıkar; çevrim ömrü ve termal güvenlik önceliği varsa LFP de değerlendirilir.",
    defLabel: "Uygulamaya göre belirlenecek (LFP / NMC)",
    defNote: "Saha uygulamalarında kimya; sıcaklık aralığı, güvenlik şartnamesi ve ağırlık hedefine göre mühendislik ekibince seçilir. Ön hesapta LFP varsayılmıştır.",
    lfpLabel: "LFP (LiFePO₄)",
    lfpNote: "Sabit ve yarı sabit uygulamalarda uzun çevrim ömrü ve termal kararlılığı nedeniyle LFP öne çıkar.",
  },
  volt: {
    user: "Belirttiğiniz sistem gerilimi esas alınmıştır.", userCustom: "Belirttiğiniz özel gerilim esas alınmıştır.",
    hvLabel: "Yüksek gerilim (> 60 V DC)", hvNote: "Yüksek gerilim mimarileri ek güvenlik gereksinimleri içerir ve mühendis değerlendirmesi gerektirir.",
    mmLabel: "Motor kontrolcüsüne göre", mmNote: "Mikromobilitede gerilim, motor ve kontrolcünün çalışma aralığına göre belirlenir.",
    pendingLabel: "Yük bilgisi tamamlanınca belirlenecek", pendingNote: "Gerilim önerisi için güç bilgisi gerekir.",
    band: (p) => `Yaklaşık ${p} tepe güç için akımı makul seviyede tutan gerilim sınıfı önerilmiştir.`,
    hvArchLabel: "Yüksek gerilim mimarisi",
    hvArch: (p) => `${p} üzerindeki güçlerde yüksek gerilim mimarisi değerlendirilir; mühendis incelemesi gerekir.`,
  },
  issue: {
    usecase: ["Kullanım alanı seçilmedi.", "Batarya hangi uygulamada kullanılacak?"],
    loads: ["Yük veya güç bilgisi yok.", "Beslemek istediğiniz cihazlar ve yaklaşık güçleri (W) nedir?"],
    hours: [(n) => `${n} yük için günlük çalışma süresi girilmedi.`, "Bu cihazlar günde kaç saat çalışıyor?"],
    runtime: ["Çalışma süresi veya günlük enerji ihtiyacı belirtilmedi.", "Sistem şarj olmadan kaç saat çalışmalı?"],
    mmVoltage: ["Mikromobilite için sistem gerilimi gerekli.", "Motor/kontrolcünüz kaç volt ile çalışıyor?"],
    customVoltage: ["Özel gerilim değeri girilmedi.", "Hedef sistem gerilimi kaç volt?"],
    temp: ["Çalışma sıcaklık aralığı eksik.", "Batarya en düşük ve en yüksek kaç °C ortamda çalışacak?"],
    env: ["Kullanım ortamı seçilmedi.", "Batarya iç mekânda mı, dış mekânda mı, araç üzerinde mi kullanılacak?"],
    charge: ["Şarj kaynağı belirtilmedi.", "Batarya hangi kaynaktan şarj edilecek?"],
    inverterPower: ["İnverter gücü için aynı anda çalışacak yüklerin toplam gücü gerekiyor; günlük enerji tüketiminden inverter gücü türetilmez.", "Aynı anda çalışacak cihazların toplam gücü (W) ve en yüksek kalkış gücü nedir?"],
    tempOrder: ["En düşük sıcaklık en yüksek sıcaklıktan büyük girilmiş.", "Sıcaklık değerlerini kontrol eder misiniz?"],
    peakLt: [(a, b) => `Tepe güç (${a}) sürekli güçten (${b}) düşük görünüyor.`, "Tepe gücü kalkış anındaki en yüksek güç olarak kontrol eder misiniz?"],
    v12High: [(p) => `12 V sistemde ${p} tepe güç çok yüksek akım gerektirir.`, "Daha yüksek bir sistem gerilimi (24 / 48 V) kullanılabilir mi?"],
    cold: "Donma noktası altındaki ortamlarda şarj için ısıtma veya sıcaklık kontrollü şarj gerekebilir.",
    mmLarge: "Girilen enerji ihtiyacı tipik mikromobilite paketlerinin üzerinde; değerleri kontrol edin.",
    defense: "Savunma / saha uygulamaları her durumda mühendis incelemesine yönlendirilir.",
    hv: "Yüksek gerilim mimarisi mühendis incelemesi gerektirir.",
    highCurrent: (e, a) => `${e ? "Tahmini" : "Hesaplanan"} tepe akım yaklaşık ${a} A; kablo, koruma ve BMS seçimi mühendis değerlendirmesi gerektirir.`,
    large: (c) => `Tahmini nominal kapasite ${c} üzerinde; büyük sistemler mühendis incelemesine yönlendirilir.`,
    weight: "Ağırlık kritik belirtilmiş ancak kapasite ihtiyacı yüksek; hedef ağırlık sınırını paylaşmanız önerilir.",
  },
  inv: {
    cont: (c) => `Sürekli ≥ ${c}`,
    estimated: (c, m, p) => `Verdiğiniz ${c} eşzamanlı güce %${m} pay eklenmiştir (varsayım). Kalkış gücü verilmediği için ${p} tepe değeri yalnızca TAHMİNDİR; motor, kompresör ve pompa gibi yüklerin kalkış akımıyla doğrulanmalıdır.`,
    user: (c, m, p) => `Verdiğiniz ${c} eşzamanlı güce %${m} pay eklenmiştir (varsayım); kalkış için verdiğiniz ${p} tepe gücü karşılanmalıdır.`,
    missingLabel: "Güç bilgisi gerekli",
    missing: "Aynı anda çalışacak yüklerin toplam gücü verilmediği için inverter gücü hesaplanmadı. Günlük enerji tüketimi (Wh) inverter gücünü belirlemez; eşzamanlı yükler ve kalkış akımları gerekir.",
    optional: (d) => `AC (230 V) cihaz beslenecekse gereklidir. ${d}`,
  },
  sum: {
    useCase: (u) => `Kullanım alanı: ${u}`, units: (n) => ` · ${n} adet sistem`,
    cont: (c) => `Sürekli güç ihtiyacı: yaklaşık ${c}`, peak: (e, p) => ` · tepe güç ${e ? "(tahmini) " : ""}${p}`,
    daily: (d) => `Günlük enerji tüketimi: yaklaşık ${d}`, runtime: (h) => `İstenen kesintisiz çalışma: ${h} saat`,
    autonomy: (d) => `Şarjsız otonomi: ${d} gün`, env: (e) => `Ortam: ${e}`, charge: (c) => `Şarj kaynağı: ${c}`,
  },
  eq: {
    bms: ["Batarya yönetim sistemi (BMS)", "Hücre dengesi, akım ve sıcaklık koruması için her sistemde gereklidir."],
    protect: ["Koruma ve ayırma elemanları", "Sigorta ve ana ayırıcı ile kısa devre ve bakım güvenliği sağlanır."],
    inverter: ["İnverter", "AC (230 V) cihazları beslemek için DC gerilimi AC'ye dönüştürür."],
    inverterMaybe: ["İnverter (gerekebilir)", "AC cihaz beslenecekse gereklidir; yük türü netleşince belirlenecek."],
    mppt: ["MPPT şarj kontrol cihazı", "Güneş panellerinden bataryayı verimli ve güvenli şarj eder."],
    charger: ["Şarj cihazı", "Şebeke veya jeneratörden kimyaya uygun şarj profili sağlar."],
    dcdc: ["DC-DC şarj dönüştürücü", "Araç alternatöründen kontrollü şarj için kullanılır."],
    heat: ["Isıtma / sıcaklık kontrollü şarj", "Donma noktası altında güvenli şarj için gerekebilir."],
    enclosure: ["Ortama uygun muhafaza", "Toz, nem ve titreşime karşı uygun koruma sınıfı seçilir."],
    monitor: ["İzleme (ekran veya uygulama)", "Şarj durumu ve sistem sağlığını takip etmeyi sağlar."],
  },
  why: {
    energy: (n, c, u) => `Yüklerin ihtiyacı olan ${n}, dönüşüm kayıpları${c ? " ve düşük sıcaklık" : ""} hesaba katılarak bataryadan çekilmesi gereken ${u} kullanılabilir enerjiye çevrilmiştir.`,
    product: (p) => `Nominal kapasite, seçilen ürünün beyan ettiği ${p} kullanılabilir oranla hesaplanmıştır.`,
    range: (hi, lo) => `Ürün henüz seçilmediği için nominal kapasite tek bir değer yerine aralık olarak verilmiştir: kullanılabilir/nominal oranı ${hi} olan bir ürün için alt, ${lo} olan bir ürün için üst değer geçerlidir.`,
    max: "Çalışma süresi ve günlük tüketimden hesaplanan ihtiyaçlardan büyük olanı esas alınmıştır.",
  },
  asrc: {
    dodProduct: "Kullanılabilir / nominal oranı", dod: "Kullanılabilir / nominal oranı (DoD)", battEff: "Batarya deşarj verimi", dcEff: "DC dağıtım verimi",
    invEff: "İnverter verimi", tempK: "Düşük sıcaklık katsayısı", peakEst: "Tepe güç tahmini", peakEstVal: (f) => `sürekli × ${f}`,
    invMargin: "İnverter sürekli güç payı", invMarginSrc: "Eşzamanlılık ve sürekli çalışma koşulları netleşince inverter veri sayfasıyla belirlenecek",
  },
  src: {
    dod: "PNNL/DOE ESGC 2020 (LFP çevrim ömrü %80 DoD esaslı); Victron ve EPEVER LFP veri sayfaları; ESS sınıfı LFP veri sayfası örneği: kullanılabilir/nominal ≈ %90",
    battEff: "Victron LFP: gidiş-dönüş %92 → tek yön √0,92 ≈ %96",
    dcEff: "Kablo kesiti ve uzunluğu bilinmeden genel kabul; montaj planıyla doğrulanacak",
    invEff: "Seçilecek inverterin veri sayfasındaki verim eğrisiyle değiştirilecek (kısmi yükte düşebilir)",
    temp: "Hücre üreticisinin sıcaklık–kapasite eğrisiyle değiştirilecek",
    peak: "Kalkış akımı bilinmeden yapılan kaba tahmin; ölçüm veya cihaz etiketiyle doğrulanmalı",
    product: "Seçilen ürünün veri sayfası",
  },
  asm: {
    separate: "Nominal kapasite, kullanılabilir enerji ve deşarj derinliği (DoD) ayrı ayrı hesaplanmıştır; verim kayıpları DoD'ye dahil değildir.",
    eff: (t, b, d, i) => `Toplam deşarj yolu verimi: ${t} (batarya ${b} × DC dağıtım ${d}${i ? ` × inverter ${i}` : ""})`,
    noAging: "Yaşlanma ve gelecekteki yük artışı payı eklenmemiştir; mühendis değerlendirmesinde belirlenecektir.",
    aging: (x) => `Yaşlanma / büyüme payı: ×${x}`,
    simultaneous: "Listelenen yüklerin aynı anda çalışabileceği varsayılmıştır.",
    autonomy1: "Otonomi belirtilmediği için 1 gün varsayılmıştır.",
    invLoss: "AC yük durumu belirsiz olduğu için inverter kayıpları hesaba katılmıştır.",
  },
  verify: {
    product: "Seçilecek ürünün veri sayfasındaki kullanılabilir enerji ve garanti koşullarındaki DoD sınırı ile nominal kapasite kesinleştirilecektir.",
    cells: "Hücre seçimi, paket dizilimi ve koruma elemanları mühendislik ekibince belirlenecektir.",
    provisional: "“Geçici varsayım” olarak işaretli değerler şirket mühendislik onayı sürecindedir.",
  },
  rec: {
    pending: "Bilgiler tamamlanınca hesaplanacak",
    capNote: (ah) => `Nominal (etiket) kapasite${ah ? `; ${ah}` : ""}. Kesin değer seçilecek ürünün kullanılabilir enerji beyanına bağlıdır.`,
    ahRange: (v, lo, hi) => `${v} sistemde yaklaşık ${lo}–${hi} Ah`,
    capPending: "Nominal kapasite, yük ve süre bilgisi tamamlanınca hesaplanır.",
    power: (c, p, e) => `Sistem yaklaşık ${c} sürekli${p ? ` ve ${e ? "tahmini " : ""}${p} tepe` : ""} gücü karşılayacak şekilde değerlendirilmelidir.`,
    powerPending: "Eşzamanlı güç bilgisi verilmedi; sürekli ve tepe güç mühendis görüşmesinde netleştirilecek.",
  },
  disclaimer: "Bu sonuç, girdiğiniz bilgilere dayanan bir ön değerlendirmedir; kesin bir mühendislik tasarımı değildir. Kapasite, gerilim, akım ve güvenlik değerleri üretim öncesinde Eisen Energy mühendisleri tarafından doğrulanır.",
};

const en: EngineText = {
  useCase: { ess: "Energy storage / backup power", solar: "Solar energy storage", "mobile-living": "Campervan / mobile living", marine: "Marine", micromobility: "Micromobility", industrial: "Industrial equipment", defense: "Defence / field application", other: "Other / custom application" },
  env: { indoor: "Indoor", outdoor: "Outdoor", vehicle: "On-vehicle", marine: "Marine environment", field: "Field / off-road" },
  charge: { grid: "Grid", solar: "Solar panels", generator: "Generator", vehicle: "Vehicle alternator", other: "Other" },
  notSpecified: "Not specified",
  status: { "kaynaklı": "sourced", "türetilmiş": "derived", "geçici varsayım": "provisional assumption" },
  confidence: { "düşük": "low", orta: "medium", "yüksek": "high" },
  chem: {
    nmcLabel: "Li-ion (NMC) — alternative: LFP",
    nmcNote: "Because weight and volume are the priority, high-energy-density NMC stands out; if cycle life and thermal safety come first, LFP is also considered.",
    defLabel: "To be determined per application (LFP / NMC)",
    defNote: "For field applications the chemistry is selected by the engineering team based on temperature range, safety specification and weight target. LFP is assumed for the preliminary calculation.",
    lfpLabel: "LFP (LiFePO₄)",
    lfpNote: "For stationary and semi-stationary applications LFP stands out thanks to its long cycle life and thermal stability.",
  },
  volt: {
    user: "The system voltage you specified has been used.", userCustom: "The custom voltage you specified has been used.",
    hvLabel: "High voltage (> 60 V DC)", hvNote: "High-voltage architectures involve additional safety requirements and need engineering assessment.",
    mmLabel: "Per motor controller", mmNote: "In micromobility the voltage is determined by the operating range of the motor and controller.",
    pendingLabel: "To be determined once load data is complete", pendingNote: "Power information is needed for a voltage recommendation.",
    band: (p) => `A voltage class that keeps current at a reasonable level for roughly ${p} peak power has been suggested.`,
    hvArchLabel: "High-voltage architecture",
    hvArch: (p) => `Above ${p}, a high-voltage architecture is considered; engineering review is required.`,
  },
  issue: {
    usecase: ["No application selected.", "In which application will the battery be used?"],
    loads: ["No load or power information.", "Which devices do you want to supply and roughly how many watts do they draw?"],
    hours: [(n) => `Daily operating time missing for ${n} load(s).`, "How many hours a day do these devices run?"],
    runtime: ["No runtime or daily energy requirement given.", "How many hours should the system run without charging?"],
    mmVoltage: ["System voltage is required for micromobility.", "At what voltage does your motor/controller operate?"],
    customVoltage: ["No custom voltage value entered.", "What is the target system voltage?"],
    temp: ["Operating temperature range is missing.", "What are the lowest and highest ambient temperatures (°C) for the battery?"],
    env: ["No operating environment selected.", "Will the battery be used indoors, outdoors or on a vehicle?"],
    charge: ["No charging source specified.", "From which source will the battery be charged?"],
    inverterPower: ["Inverter sizing needs the total power of loads running at the same time; inverter power is not derived from daily energy consumption.", "What is the total power (W) of devices running simultaneously and the highest start-up power?"],
    tempOrder: ["The minimum temperature is higher than the maximum.", "Could you check the temperature values?"],
    peakLt: [(a, b) => `Peak power (${a}) appears lower than continuous power (${b}).`, "Could you check that peak power is the highest power at start-up?"],
    v12High: [(p) => `${p} peak power on a 12 V system requires very high current.`, "Could a higher system voltage (24 / 48 V) be used?"],
    cold: "Below freezing, heating or temperature-controlled charging may be required.",
    mmLarge: "The entered energy requirement is above typical micromobility packs; please check the values.",
    defense: "Defence / field applications are always referred to engineering review.",
    hv: "A high-voltage architecture requires engineering review.",
    highCurrent: (e, a) => `${e ? "Estimated" : "Calculated"} peak current is about ${a} A; cable, protection and BMS selection require engineering assessment.`,
    large: (c) => `Estimated nominal capacity exceeds ${c}; large systems are referred to engineering review.`,
    weight: "Weight is marked as critical but the capacity requirement is high; we recommend sharing your target weight limit.",
  },
  inv: {
    cont: (c) => `Continuous ≥ ${c}`,
    estimated: (c, m, p) => `A ${m}% margin has been added to the ${c} simultaneous power you provided (assumption). As no start-up power was given, the ${p} peak value is only an ESTIMATE and must be verified against the start-up current of loads such as motors, compressors and pumps.`,
    user: (c, m, p) => `A ${m}% margin has been added to the ${c} simultaneous power you provided (assumption); the ${p} start-up peak you specified must be covered.`,
    missingLabel: "Power information needed",
    missing: "Inverter power was not calculated because the total power of simultaneous loads was not given. Daily energy consumption (Wh) does not determine inverter power; simultaneous loads and start-up currents are needed.",
    optional: (d) => `Required if AC (230 V) devices will be supplied. ${d}`,
  },
  sum: {
    useCase: (u) => `Application: ${u}`, units: (n) => ` · ${n} systems`,
    cont: (c) => `Continuous power requirement: approx. ${c}`, peak: (e, p) => ` · peak power ${e ? "(estimated) " : ""}${p}`,
    daily: (d) => `Daily energy consumption: approx. ${d}`, runtime: (h) => `Required uninterrupted runtime: ${h} h`,
    autonomy: (d) => `Autonomy without charging: ${d} day(s)`, env: (e) => `Environment: ${e}`, charge: (c) => `Charging source: ${c}`,
  },
  eq: {
    bms: ["Battery management system (BMS)", "Required in every system for cell balancing, current and temperature protection."],
    protect: ["Protection and isolation devices", "Fuse and main disconnect provide short-circuit and maintenance safety."],
    inverter: ["Inverter", "Converts DC to AC to supply AC (230 V) devices."],
    inverterMaybe: ["Inverter (may be needed)", "Required if AC devices will be supplied; to be determined once load types are clear."],
    mppt: ["MPPT charge controller", "Charges the battery efficiently and safely from solar panels."],
    charger: ["Battery charger", "Provides a chemistry-appropriate charge profile from grid or generator."],
    dcdc: ["DC-DC charger", "Used for controlled charging from the vehicle alternator."],
    heat: ["Heating / temperature-controlled charging", "May be required for safe charging below freezing."],
    enclosure: ["Environment-appropriate enclosure", "A suitable protection class against dust, moisture and vibration is selected."],
    monitor: ["Monitoring (display or app)", "Lets you track state of charge and system health."],
  },
  why: {
    energy: (n, c, u) => `The ${n} needed by the loads has been converted, accounting for conversion losses${c ? " and low temperature" : ""}, into ${u} of usable energy to be drawn from the battery.`,
    product: (p) => `Nominal capacity has been calculated with the ${p} usable fraction declared for the selected product.`,
    range: (hi, lo) => `Because no product has been selected yet, nominal capacity is given as a range rather than a single value: the lower figure applies to a product with a usable/nominal ratio of ${hi}, the upper figure to one with ${lo}.`,
    max: "The larger of the requirements calculated from runtime and daily consumption has been used.",
  },
  asrc: {
    dodProduct: "Usable / nominal ratio", dod: "Usable / nominal ratio (DoD)", battEff: "Battery discharge efficiency", dcEff: "DC distribution efficiency",
    invEff: "Inverter efficiency", tempK: "Low-temperature factor", peakEst: "Peak power estimate", peakEstVal: (f) => `continuous × ${f}`,
    invMargin: "Inverter continuous power margin", invMarginSrc: "To be set from the inverter datasheet once simultaneity and continuous operating conditions are clear",
  },
  src: {
    dod: "PNNL/DOE ESGC 2020 (LFP cycle life based on 80% DoD); Victron and EPEVER LFP datasheets; example ESS-class LFP datasheet: usable/nominal ≈ 90%",
    battEff: "Victron LFP: round-trip 92% → one-way √0.92 ≈ 96%",
    dcEff: "General assumption without known cable cross-section and length; to be verified with the installation plan",
    invEff: "To be replaced by the efficiency curve in the selected inverter's datasheet (may be lower at partial load)",
    temp: "To be replaced by the cell manufacturer's temperature–capacity curve",
    peak: "Rough estimate without known start-up current; must be verified by measurement or device label",
    product: "Selected product datasheet",
  },
  asm: {
    separate: "Nominal capacity, usable energy and depth of discharge (DoD) are calculated separately; efficiency losses are not included in DoD.",
    eff: (t, b, d, i) => `Total discharge path efficiency: ${t} (battery ${b} × DC distribution ${d}${i ? ` × inverter ${i}` : ""})`,
    noAging: "No ageing or future load growth margin has been added; this will be set during engineering assessment.",
    aging: (x) => `Ageing / growth margin: ×${x}`,
    simultaneous: "All listed loads are assumed to be able to run at the same time.",
    autonomy1: "As no autonomy was specified, 1 day has been assumed.",
    invLoss: "As the AC load situation is unclear, inverter losses have been included.",
  },
  verify: {
    product: "Nominal capacity will be finalised using the usable energy in the selected product's datasheet and the DoD limit in its warranty terms.",
    cells: "Cell selection, pack configuration and protection devices will be determined by the engineering team.",
    provisional: "Values marked “provisional assumption” are pending company engineering approval.",
  },
  rec: {
    pending: "Will be calculated once the information is complete",
    capNote: (ah) => `Nominal (label) capacity${ah ? `; ${ah}` : ""}. The exact value depends on the usable energy declared for the selected product.`,
    ahRange: (v, lo, hi) => `approx. ${lo}–${hi} Ah on a ${v} system`,
    capPending: "Nominal capacity is calculated once load and duration information is complete.",
    power: (c, p, e) => `The system should be assessed to cover approx. ${c} continuous${p ? ` and ${e ? "estimated " : ""}${p} peak` : ""} power.`,
    powerPending: "No simultaneous power information was given; continuous and peak power will be clarified with the engineers.",
  },
  disclaimer: "This result is a preliminary assessment based on the information you entered; it is not a final engineering design. Capacity, voltage, current and safety values are verified by Eisen Energy engineers before production.",
};

const de: EngineText = {
  useCase: { ess: "Energiespeicher / Notstrom", solar: "Solarstromspeicher", "mobile-living": "Wohnmobil / mobiles Wohnen", marine: "Marine", micromobility: "Mikromobilität", industrial: "Industrieanlagen", defense: "Verteidigung / Feldanwendung", other: "Sonstige / Sonderanwendung" },
  env: { indoor: "Innenbereich", outdoor: "Außenbereich", vehicle: "Im Fahrzeug", marine: "Maritime Umgebung", field: "Feld / Gelände" },
  charge: { grid: "Netz", solar: "Solarmodule", generator: "Generator", vehicle: "Lichtmaschine", other: "Sonstige" },
  notSpecified: "Nicht angegeben",
  status: { "kaynaklı": "belegt", "türetilmiş": "abgeleitet", "geçici varsayım": "vorläufige Annahme" },
  confidence: { "düşük": "niedrig", orta: "mittel", "yüksek": "hoch" },
  chem: {
    nmcLabel: "Li-Ion (NMC) — Alternative: LFP",
    nmcNote: "Da Gewicht und Volumen Vorrang haben, bietet sich NMC mit hoher Energiedichte an; stehen Zyklenlebensdauer und thermische Sicherheit im Vordergrund, wird auch LFP geprüft.",
    defLabel: "Je nach Anwendung festzulegen (LFP / NMC)",
    defNote: "Bei Feldanwendungen wählt das Engineering-Team die Zellchemie nach Temperaturbereich, Sicherheitsspezifikation und Zielgewicht. Für die Vorberechnung wurde LFP angenommen.",
    lfpLabel: "LFP (LiFePO₄)",
    lfpNote: "Für stationäre und teilstationäre Anwendungen bietet sich LFP wegen langer Zyklenlebensdauer und thermischer Stabilität an.",
  },
  volt: {
    user: "Die von Ihnen angegebene Systemspannung wurde zugrunde gelegt.", userCustom: "Die von Ihnen angegebene Sonderspannung wurde zugrunde gelegt.",
    hvLabel: "Hochvolt (> 60 V DC)", hvNote: "Hochvolt-Architekturen haben zusätzliche Sicherheitsanforderungen und erfordern eine technische Bewertung.",
    mmLabel: "Je nach Motorsteuerung", mmNote: "In der Mikromobilität richtet sich die Spannung nach dem Arbeitsbereich von Motor und Steuerung.",
    pendingLabel: "Wird nach vollständigen Lastangaben festgelegt", pendingNote: "Für eine Spannungsempfehlung werden Leistungsangaben benötigt.",
    band: (p) => `Empfohlen wird eine Spannungsklasse, die den Strom bei ca. ${p} Spitzenleistung in einem vernünftigen Bereich hält.`,
    hvArchLabel: "Hochvolt-Architektur",
    hvArch: (p) => `Oberhalb von ${p} wird eine Hochvolt-Architektur geprüft; eine technische Prüfung ist erforderlich.`,
  },
  issue: {
    usecase: ["Kein Anwendungsbereich gewählt.", "In welcher Anwendung wird die Batterie eingesetzt?"],
    loads: ["Keine Last- oder Leistungsangaben.", "Welche Geräte möchten Sie versorgen und welche Leistung (W) haben sie ungefähr?"],
    hours: [(n) => `Für ${n} Verbraucher fehlt die tägliche Betriebsdauer.`, "Wie viele Stunden am Tag laufen diese Geräte?"],
    runtime: ["Keine Laufzeit und kein täglicher Energiebedarf angegeben.", "Wie viele Stunden soll das System ohne Laden laufen?"],
    mmVoltage: ["Für Mikromobilität wird die Systemspannung benötigt.", "Mit welcher Spannung arbeitet Ihr Motor bzw. Ihre Steuerung?"],
    customVoltage: ["Kein Wert für die Sonderspannung eingegeben.", "Wie hoch ist die Zielsystemspannung?"],
    temp: ["Betriebstemperaturbereich fehlt.", "Bei welcher niedrigsten und höchsten Umgebungstemperatur (°C) arbeitet die Batterie?"],
    env: ["Keine Einsatzumgebung gewählt.", "Wird die Batterie innen, außen oder im Fahrzeug eingesetzt?"],
    charge: ["Keine Ladequelle angegeben.", "Aus welcher Quelle wird die Batterie geladen?"],
    inverterPower: ["Für die Wechselrichterleistung wird die Gesamtleistung gleichzeitig laufender Verbraucher benötigt; sie wird nicht aus dem Tagesenergieverbrauch abgeleitet.", "Wie hoch ist die Gesamtleistung (W) gleichzeitig laufender Geräte und die höchste Anlaufleistung?"],
    tempOrder: ["Die Mindesttemperatur ist höher als die Höchsttemperatur.", "Könnten Sie die Temperaturwerte prüfen?"],
    peakLt: [(a, b) => `Die Spitzenleistung (${a}) scheint niedriger als die Dauerleistung (${b}).`, "Könnten Sie prüfen, ob die Spitzenleistung die höchste Leistung beim Anlauf ist?"],
    v12High: [(p) => `${p} Spitzenleistung erfordern in einem 12-V-System sehr hohe Ströme.`, "Wäre eine höhere Systemspannung (24 / 48 V) möglich?"],
    cold: "Unter dem Gefrierpunkt kann eine Heizung oder temperaturgeregeltes Laden erforderlich sein.",
    mmLarge: "Der angegebene Energiebedarf liegt über typischen Mikromobilitäts-Packs; bitte prüfen Sie die Werte.",
    defense: "Verteidigungs- und Feldanwendungen werden grundsätzlich an die technische Prüfung weitergeleitet.",
    hv: "Eine Hochvolt-Architektur erfordert eine technische Prüfung.",
    highCurrent: (e, a) => `${e ? "Geschätzter" : "Berechneter"} Spitzenstrom ca. ${a} A; Kabel, Schutz und BMS-Auswahl erfordern eine technische Bewertung.`,
    large: (c) => `Die geschätzte Nennkapazität liegt über ${c}; große Systeme werden an die technische Prüfung weitergeleitet.`,
    weight: "Gewicht ist als kritisch markiert, der Kapazitätsbedarf ist jedoch hoch; bitte teilen Sie Ihr Zielgewicht mit.",
  },
  inv: {
    cont: (c) => `Dauer ≥ ${c}`,
    estimated: (c, m, p) => `Auf die angegebene gleichzeitige Leistung von ${c} wurde ein Aufschlag von ${m} % addiert (Annahme). Da keine Anlaufleistung angegeben wurde, ist der Spitzenwert von ${p} nur eine SCHÄTZUNG und muss anhand des Anlaufstroms von Motoren, Kompressoren oder Pumpen geprüft werden.`,
    user: (c, m, p) => `Auf die angegebene gleichzeitige Leistung von ${c} wurde ein Aufschlag von ${m} % addiert (Annahme); die angegebene Anlaufspitze von ${p} muss abgedeckt werden.`,
    missingLabel: "Leistungsangabe erforderlich",
    missing: "Die Wechselrichterleistung wurde nicht berechnet, da die Gesamtleistung gleichzeitiger Verbraucher fehlt. Der Tagesenergieverbrauch (Wh) bestimmt nicht die Wechselrichterleistung; benötigt werden gleichzeitige Lasten und Anlaufströme.",
    optional: (d) => `Erforderlich, wenn AC-Geräte (230 V) versorgt werden. ${d}`,
  },
  sum: {
    useCase: (u) => `Anwendung: ${u}`, units: (n) => ` · ${n} Systeme`,
    cont: (c) => `Dauerleistungsbedarf: ca. ${c}`, peak: (e, p) => ` · Spitzenleistung ${e ? "(geschätzt) " : ""}${p}`,
    daily: (d) => `Täglicher Energieverbrauch: ca. ${d}`, runtime: (h) => `Gewünschte unterbrechungsfreie Laufzeit: ${h} h`,
    autonomy: (d) => `Autonomie ohne Laden: ${d} Tag(e)`, env: (e) => `Umgebung: ${e}`, charge: (c) => `Ladequelle: ${c}`,
  },
  eq: {
    bms: ["Batteriemanagementsystem (BMS)", "In jedem System für Zellausgleich, Strom- und Temperaturschutz erforderlich."],
    protect: ["Schutz- und Trennelemente", "Sicherung und Hauptschalter sorgen für Kurzschluss- und Wartungssicherheit."],
    inverter: ["Wechselrichter", "Wandelt Gleichspannung in Wechselspannung für AC-Geräte (230 V)."],
    inverterMaybe: ["Wechselrichter (ggf. erforderlich)", "Erforderlich, wenn AC-Geräte versorgt werden; wird festgelegt, sobald die Lastarten klar sind."],
    mppt: ["MPPT-Laderegler", "Lädt die Batterie effizient und sicher über Solarmodule."],
    charger: ["Ladegerät", "Liefert ein zellchemiegerechtes Ladeprofil aus Netz oder Generator."],
    dcdc: ["DC-DC-Ladewandler", "Für kontrolliertes Laden über die Lichtmaschine."],
    heat: ["Heizung / temperaturgeregeltes Laden", "Kann für sicheres Laden unter dem Gefrierpunkt erforderlich sein."],
    enclosure: ["Umgebungsgerechtes Gehäuse", "Eine passende Schutzart gegen Staub, Feuchtigkeit und Vibration wird gewählt."],
    monitor: ["Überwachung (Display oder App)", "Ermöglicht die Kontrolle von Ladezustand und Systemzustand."],
  },
  why: {
    energy: (n, c, u) => `Der Bedarf der Verbraucher von ${n} wurde unter Berücksichtigung der Wandlungsverluste${c ? " und niedriger Temperatur" : ""} in ${u} nutzbare Energie umgerechnet, die der Batterie entnommen werden muss.`,
    product: (p) => `Die Nennkapazität wurde mit dem für das gewählte Produkt angegebenen nutzbaren Anteil von ${p} berechnet.`,
    range: (hi, lo) => `Da noch kein Produkt gewählt ist, wird die Nennkapazität als Spanne angegeben: Der untere Wert gilt für ein Produkt mit einem Verhältnis nutzbar/nominal von ${hi}, der obere für eines mit ${lo}.`,
    max: "Zugrunde gelegt wurde der größere der aus Laufzeit und Tagesverbrauch berechneten Bedarfe.",
  },
  asrc: {
    dodProduct: "Verhältnis nutzbar / nominal", dod: "Verhältnis nutzbar / nominal (DoD)", battEff: "Entladewirkungsgrad der Batterie", dcEff: "Wirkungsgrad DC-Verteilung",
    invEff: "Wechselrichter-Wirkungsgrad", tempK: "Niedertemperaturfaktor", peakEst: "Schätzung der Spitzenleistung", peakEstVal: (f) => `Dauer × ${f}`,
    invMargin: "Aufschlag Wechselrichter-Dauerleistung", invMarginSrc: "Wird anhand des Wechselrichter-Datenblatts festgelegt, sobald Gleichzeitigkeit und Dauerbetrieb geklärt sind",
  },
  src: {
    dod: "PNNL/DOE ESGC 2020 (LFP-Zyklenlebensdauer auf Basis 80 % DoD); Victron- und EPEVER-LFP-Datenblätter; Beispiel ESS-LFP-Datenblatt: nutzbar/nominal ≈ 90 %",
    battEff: "Victron LFP: Round-Trip 92 % → eine Richtung √0,92 ≈ 96 %",
    dcEff: "Allgemeine Annahme ohne bekannten Kabelquerschnitt und -länge; wird mit dem Montageplan geprüft",
    invEff: "Wird durch die Wirkungsgradkurve aus dem Datenblatt des gewählten Wechselrichters ersetzt (bei Teillast ggf. niedriger)",
    temp: "Wird durch die Temperatur-Kapazitäts-Kurve des Zellherstellers ersetzt",
    peak: "Grobe Schätzung ohne bekannten Anlaufstrom; durch Messung oder Typenschild zu prüfen",
    product: "Datenblatt des gewählten Produkts",
  },
  asm: {
    separate: "Nennkapazität, nutzbare Energie und Entladetiefe (DoD) werden getrennt berechnet; Wirkungsgradverluste sind nicht in der DoD enthalten.",
    eff: (t, b, d, i) => `Gesamtwirkungsgrad des Entladepfads: ${t} (Batterie ${b} × DC-Verteilung ${d}${i ? ` × Wechselrichter ${i}` : ""})`,
    noAging: "Kein Aufschlag für Alterung oder künftigen Mehrbedarf; dieser wird bei der technischen Bewertung festgelegt.",
    aging: (x) => `Alterungs- / Wachstumsaufschlag: ×${x}`,
    simultaneous: "Es wird angenommen, dass alle aufgeführten Verbraucher gleichzeitig laufen können.",
    autonomy1: "Da keine Autonomie angegeben wurde, wird 1 Tag angenommen.",
    invLoss: "Da unklar ist, ob AC-Lasten vorhanden sind, wurden Wechselrichterverluste berücksichtigt.",
  },
  verify: {
    product: "Die Nennkapazität wird anhand der nutzbaren Energie im Datenblatt des gewählten Produkts und der DoD-Grenze der Garantiebedingungen festgelegt.",
    cells: "Zellauswahl, Pack-Verschaltung und Schutzelemente werden vom Engineering-Team festgelegt.",
    provisional: "Als „vorläufige Annahme“ gekennzeichnete Werte befinden sich in der technischen Freigabe des Unternehmens.",
  },
  rec: {
    pending: "Wird nach vollständigen Angaben berechnet",
    capNote: (ah) => `Nennkapazität (Typenschild)${ah ? `; ${ah}` : ""}. Der genaue Wert hängt von der angegebenen nutzbaren Energie des gewählten Produkts ab.`,
    ahRange: (v, lo, hi) => `ca. ${lo}–${hi} Ah im ${v}-System`,
    capPending: "Die Nennkapazität wird berechnet, sobald Last- und Zeitangaben vollständig sind.",
    power: (c, p, e) => `Das System sollte für ca. ${c} Dauer-${p ? ` und ${e ? "geschätzte " : ""}${p} Spitzen` : ""}leistung ausgelegt werden.`,
    powerPending: "Keine Angabe zur gleichzeitigen Leistung; Dauer- und Spitzenleistung werden im Gespräch mit den Ingenieuren geklärt.",
  },
  disclaimer: "Dieses Ergebnis ist eine Vorabbewertung auf Basis Ihrer Angaben und keine endgültige technische Auslegung. Kapazität, Spannung, Strom und Sicherheitswerte werden vor der Produktion von Eisen-Energy-Ingenieuren geprüft.",
};

export const engineText: Record<Locale, EngineText> = { tr, en, de };
