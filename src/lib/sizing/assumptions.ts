/**
 * ÖN BOYUTLANDIRMA VARSAYIMLARI
 * ─────────────────────────────────────────────────────────────
 * Kavramlar (birbirine karıştırılmaz):
 *  • Nominal enerji (Wh)      = nominal gerilim × nominal kapasite (Ah). Etikette yazan değer.
 *  • Kullanılabilir enerji    = üreticinin veri sayfasında beyan ettiği, BMS sınırları içinde
 *                               çekilebilen enerji. Ürüne özeldir; bilinmeden evrensel değer yoktur.
 *  • Tasarım DoD'si (%)       = sistemin her döngüde nominal enerjinin ne kadarını kullanacağı
 *                               (işletme tercihi; çevrim ömrü ve garanti koşullarını belirler).
 *  • Verim                    = bataryadan yüke giden yoldaki kayıplar (DoD ile aynı şey değildir).
 *
 * Her değer `status` taşır:
 *  - "kaynaklı"       : birincil kaynak/üretici belgesiyle doğrudan desteklenir
 *  - "türetilmiş"     : kaynaklı bir değerden hesaplanmıştır (yöntem `source` içinde)
 *  - "geçici varsayım": doğrulanmamıştır; mühendislik onayı veya ürün veri sayfası gerekir
 *
 * Gerçek ürün seçildiğinde, veri sayfasındaki "kullanılabilir enerji / nominal enerji" oranı
 * `productUsableFraction` olarak girilmeli ve garanti koşullarındaki DoD sınırı aşılmamalıdır.
 * Kaynak listesi için README → "Kullanılabilir kapasite hesabı" bölümüne bakın.
 */
export type AssumptionStatus = "kaynaklı" | "türetilmiş" | "geçici varsayım";
export interface Assumption<T = number> { value: T; status: AssumptionStatus; source: string }

/** Mühendislik ekibi tüm seti onayladığında true yapılır */
export const ASSUMPTIONS_APPROVED = false;

export const sizingAssumptions = {
  /**
   * Ürün bilinmediğinde kullanılan tasarım DoD aralığı.
   * Alt sınır (%80): PNNL/DOE 2020 maliyet-performans raporunun LFP çevrim ömrü varsayımı
   * "80% DOD" esaslıdır; Victron LFP veri sayfası çevrim ömrünü %80 DoD'de verir; EPEVER
   * 51,2 V LFP veri sayfası "önerilen deşarj derinliği %80" yazar.
   * Üst sınır (%90): ESS sınıfı LFP ürün veri sayfalarında görülen kullanılabilir/nominal
   * oranı (ör. 8,9 kWh nominal / 8,0 kWh kullanılabilir, DoD %90). Daha yüksek oranlar
   * (ör. %95+) yalnızca o ürünün veri sayfası ve garantisi bunu beyan ediyorsa kullanılmalıdır.
   */
  designDod: {
    conservative: { value: 0.8, status: "kaynaklı", source: "PNNL/DOE ESGC 2020 (LFP çevrim ömrü %80 DoD esaslı); Victron ve EPEVER LFP veri sayfaları" } as Assumption,
    typical: { value: 0.9, status: "kaynaklı", source: "ESS sınıfı LFP veri sayfası örneği: kullanılabilir/nominal ≈ %90" } as Assumption,
  },
  /** Ürün veri sayfası girildiğinde (0–1) DoD aralığının yerini alır. null = ürün bilinmiyor */
  productUsableFraction: null as Assumption | null,

  /**
   * Batarya deşarj (tek yön) verimi. Victron LFP veri sayfası gidiş-dönüş verimini %92 verir;
   * tek yön için √0,92 ≈ 0,96 alınmıştır. NMC için ayrı birincil veri girilmemiştir.
   */
  batteryDischargeEfficiency: { value: 0.96, status: "türetilmiş", source: "Victron LFP: gidiş-dönüş %92 → tek yön √0,92 ≈ %96" } as Assumption,
  /** DC dağıtım (kablo, koruma) kaybı */
  dcWiringEfficiency: { value: 0.98, status: "geçici varsayım", source: "Kablo kesiti ve uzunluğu bilinmeden genel kabul; montaj planıyla doğrulanacak" } as Assumption,
  /** İnverter verimi (yalnızca inverter mimaride varsa uygulanır) */
  inverterEfficiency: { value: 0.9, status: "geçici varsayım", source: "Seçilecek inverterin veri sayfasındaki verim eğrisiyle değiştirilecek (kısmi yükte düşebilir)" } as Assumption,

  /** Düşük sıcaklıkta kullanılabilir kapasite katsayısı (en düşük çalışma sıcaklığına göre) */
  temperatureFactor: {
    value: [
      { below: -10, factor: 0.7 },
      { below: 0, factor: 0.8 },
      { below: 10, factor: 0.9 },
    ],
    status: "geçici varsayım",
    source: "Hücre üreticisinin sıcaklık–kapasite eğrisiyle değiştirilecek",
  } as Assumption<{ below: number; factor: number }[]>,

  /**
   * Yaşlanma / gelecekteki yük artışı payı. Varsayılan 1 = pay EKLENMEZ ve bu durum raporda
   * açıkça belirtilir; ömür sonu kapasite kriteri (ör. nominalin %80'i) mühendis tarafından seçilir.
   */
  agingReserve: { value: 1, status: "geçici varsayım", source: "Varsayılan olarak eklenmez; garanti/ömür sonu kriterine göre mühendis belirler" } as Assumption,

  /** Liste girildiğinde yüklerin eşzamanlılık katsayısı (muhafazakâr: 1) */
  simultaneity: { value: 1, status: "geçici varsayım", source: "Tüm yüklerin aynı anda çalışabileceği varsayılır" } as Assumption,
  /** Tepe güç verilmediğinde sürekli güce uygulanan TAHMİN katsayısı (yalnızca etiketli tahmin) */
  defaultPeakFactor: { value: 1.5, status: "geçici varsayım", source: "Kalkış akımı bilinmeden yapılan kaba tahmin; ölçüm veya cihaz etiketiyle doğrulanmalı" } as Assumption,

  /** Önerilen gerilim eşikleri (tepe güce göre, W) */
  voltageBands: [
    { maxPeakW: 1200, label: "12 V", value: 12.8 },
    { maxPeakW: 3000, label: "24 V", value: 25.6 },
    { maxPeakW: 10000, label: "48 V", value: 51.2 },
  ],
  /** Bu akımın üzerindeki tasarımlar uyarı alır (A) */
  highCurrentA: 200,
  /** Mühendis onayına zorunlu yönlendirme eşiği (Wh, nominal) */
  reviewEnergyWh: 20000,
  /** Hücre varsayımları — hücre seçimi yapılmadan yalnızca taslak dizilim için */
  cells: {
    LFP: { nominalV: 3.2, minV: 2.8, ah: 100, label: "LFP prizmatik (varsayım)" },
    NMC: { nominalV: 3.6, minV: 3.0, ah: 5, label: "NMC silindirik 21700 (varsayım)" },
  },
  /** Koruma elemanı için sürekli akıma uygulanan pay */
  protectionMargin: 1.25,
};

/** Kullanım derinliği aralığı: ürün oranı biliniyorsa tek değer, bilinmiyorsa [muhafazakâr, tipik] */
export function usableFractionRange(): { low: number; high: number; fromProduct: boolean } {
  const p = sizingAssumptions.productUsableFraction;
  if (p) return { low: p.value, high: p.value, fromProduct: true };
  return { low: sizingAssumptions.designDod.conservative.value, high: sizingAssumptions.designDod.typical.value, fromProduct: false };
}
