/**
 * ÜRÜN KATALOĞU — ÖRNEK VERİ
 * ─────────────────────────────────────────────────────────────
 * Aşağıdaki ürünlerin TAMAMI arayüzü göstermek için hazırlanmış örnek
 * kayıtlardır. Ürün adları, teknik değerler, fiyatlar ve stok durumları
 * gerçek değildir. Şirketin onaylı ürün verisi geldiğinde bu dosya
 * (veya bağlanacak CMS / veritabanı) güncellenmelidir.
 * `sample: true` olan ürünlerde arayüz "Örnek ürün" rozetini gösterir.
 */

export type ProductVisualKind = "module" | "rack" | "pack" | "rugged" | "display" | "slim";

export type Pricing =
  | { mode: "price"; amount: number }
  | { mode: "quote" };

export type StockStatus = "in_stock" | "low_stock" | "on_order" | "out_of_stock";

export interface ProductSpec {
  label: string;
  value: string;
  group?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: CategorySlug;
  summary: string;
  description: string[];
  technology: string;
  /** Filtreleme için sayısal alanlar (örnek) */
  nominalVoltage: number | null;
  energyWh: number | null;
  useCases: string[];
  specs: ProductSpec[];
  compatibility: string[];
  warnings: string[];
  pricing: Pricing;
  stock: StockStatus;
  leadTime: string | null;
  visual: { kind: ProductVisualKind; cells?: number; accent?: "green" | "silver" | "amber" };
  sample: boolean;
  featured?: boolean;
}

export type CategorySlug = "enerji-depolama" | "mikromobilite" | "endustriyel" | "savunma" | "aksesuar";

export const categories: { slug: CategorySlug; name: string; description: string }[] = [
  { slug: "enerji-depolama", name: "Enerji Depolama", description: "Sabit ve modüler depolama sistemleri" },
  { slug: "mikromobilite", name: "Mikromobilite", description: "Hafif ve kompakt şehir içi mobilite paketleri" },
  { slug: "endustriyel", name: "Endüstriyel", description: "Kesintisiz güç gerektiren sistemler" },
  { slug: "savunma", name: "Savunma & Saha", description: "Zorlu saha koşulları için özel sistemler" },
  { slug: "aksesuar", name: "İzleme & Aksesuar", description: "İzleme, bağlantı ve tamamlayıcı ekipman" },
];

export const stockLabels: Record<StockStatus, string> = {
  in_stock: "Stokta",
  low_stock: "Sınırlı stok",
  on_order: "Tedarik sürecinde",
  out_of_stock: "Stokta yok",
};

const SAMPLE_NOTE = "Örnek değer";

export const products: Product[] = [
  {
    id: "p-ess-48",
    slug: "moduler-depolama-modulu-48v",
    name: "Modüler Depolama Modülü 48 V",
    shortName: "ESS Modül 48 V",
    category: "enerji-depolama",
    summary: "Ev ve küçük ticari depolama sistemleri için istiflenebilir LFP modül yapısı.",
    description: [
      "Sabit enerji depolama uygulamaları için tasarlanan modüler yapı; birden fazla modülün paralel bağlanarak kapasitenin büyütülebildiği sistemleri temsil eder.",
      "Bu sayfadaki teknik değerler örnek amaçlıdır. Onaylı ürün verisi eklendiğinde teknik tablo otomatik olarak güncellenecektir.",
    ],
    technology: "LFP (LiFePO₄)",
    nominalVoltage: 51.2,
    energyWh: 5120,
    useCases: ["Güneş enerjisi depolama", "Yedek güç", "Küçük ticari"],
    specs: [
      { group: "Elektriksel", label: "Nominal gerilim", value: `51,2 V · ${SAMPLE_NOTE}` },
      { group: "Elektriksel", label: "Nominal enerji", value: `5,12 kWh · ${SAMPLE_NOTE}` },
      { group: "Elektriksel", label: "Hücre kimyası", value: "LFP" },
      { group: "Yönetim", label: "BMS", value: "Entegre · iletişim protokolü doğrulanacak" },
      { group: "Mekanik", label: "Montaj", value: "Raf / zemin · doğrulanacak" },
      { group: "Çevresel", label: "Kullanım ortamı", value: "İç mekân · doğrulanacak" },
    ],
    compatibility: [
      "İnverter uyumluluğu ürün verisi onaylandığında listelenecektir.",
      "Paralel bağlantı sınırı mühendislik onayına tabidir.",
    ],
    warnings: ["Kurulum yetkili kişilerce yapılmalıdır.", "Şarj sıcaklık aralığı ürün veri sayfasında belirtilecektir."],
    pricing: { mode: "price", amount: 64900 },
    stock: "in_stock",
    leadTime: "Teslimat süresi netleştirilecek",
    visual: { kind: "module", cells: 16, accent: "green" },
    sample: true,
    featured: true,
  },
  {
    id: "p-ess-rack",
    slug: "raf-tipi-depolama-kabini",
    name: "Raf Tipi Depolama Kabini",
    shortName: "Raf Kabini",
    category: "enerji-depolama",
    summary: "Projeye özel boyutlandırılan, çoklu modül barındıran depolama kabini.",
    description: [
      "Ticari ve endüstriyel tesislerde, ihtiyaca göre modül sayısı belirlenen kabin tipi depolama sistemlerini temsil eder.",
      "Kapasite ve yapılandırma projeye göre belirlendiği için fiyat teklif ile verilir.",
    ],
    technology: "LFP (LiFePO₄)",
    nominalVoltage: null,
    energyWh: null,
    useCases: ["Ticari depolama", "Tepe yük yönetimi", "Yedek güç"],
    specs: [
      { group: "Elektriksel", label: "Sistem gerilimi", value: "Projeye göre" },
      { group: "Elektriksel", label: "Kapasite", value: "Projeye göre" },
      { group: "Yönetim", label: "İzleme", value: "Projeye göre" },
      { group: "Mekanik", label: "Kabin", value: "Projeye göre" },
    ],
    compatibility: ["Uyumluluk proje kapsamında mühendislik ekibince belirlenir."],
    warnings: ["Saha keşfi ve mühendislik onayı gerektirir."],
    pricing: { mode: "quote" },
    stock: "on_order",
    leadTime: "Projeye göre",
    visual: { kind: "rack", accent: "silver" },
    sample: true,
    featured: true,
  },
  {
    id: "p-mm-36",
    slug: "mikromobilite-paketi-36v",
    name: "Mikromobilite Batarya Paketi 36 V",
    shortName: "Mobilite 36 V",
    category: "mikromobilite",
    summary: "Şehir içi hafif araçlar için dengeli, kompakt lityum paket.",
    description: [
      "Günlük yoğun kullanıma dayanıklı, hafif ve kompakt paket yapısını temsil eder.",
      "Konnektör tipi, boyut ve kontrolcü uyumluluğu ürün verisi onaylandığında eklenecektir.",
    ],
    technology: "Li-ion (NMC)",
    nominalVoltage: 36,
    energyWh: 504,
    useCases: ["E-scooter", "E-bisiklet", "Hafif taşıma"],
    specs: [
      { group: "Elektriksel", label: "Nominal gerilim", value: `36 V · ${SAMPLE_NOTE}` },
      { group: "Elektriksel", label: "Nominal enerji", value: `504 Wh · ${SAMPLE_NOTE}` },
      { group: "Elektriksel", label: "Hücre formatı", value: "Silindirik · doğrulanacak" },
      { group: "Yönetim", label: "BMS", value: "Entegre" },
      { group: "Mekanik", label: "Konnektör", value: "Doğrulanacak" },
    ],
    compatibility: ["Motor kontrolcüsü gerilim aralığı ile uyum kontrol edilmelidir."],
    warnings: ["Yalnızca uyumlu şarj cihazı ile şarj edilmelidir."],
    pricing: { mode: "price", amount: 11450 },
    stock: "low_stock",
    leadTime: "Teslimat süresi netleştirilecek",
    visual: { kind: "slim", cells: 10, accent: "green" },
    sample: true,
    featured: true,
  },
  {
    id: "p-mm-48",
    slug: "mikromobilite-paketi-48v",
    name: "Mikromobilite Batarya Paketi 48 V",
    shortName: "Mobilite 48 V",
    category: "mikromobilite",
    summary: "Daha yüksek güç isteyen hafif araçlar için 48 V paket yapısı.",
    description: [
      "Daha yüksek motor gücü gerektiren hafif araçlar için paket yapısını temsil eder.",
      "Bu ürün örnek olarak stokta yok durumunda gösterilmektedir.",
    ],
    technology: "Li-ion (NMC)",
    nominalVoltage: 48,
    energyWh: 720,
    useCases: ["E-scooter", "Kargo bisikleti"],
    specs: [
      { group: "Elektriksel", label: "Nominal gerilim", value: `48 V · ${SAMPLE_NOTE}` },
      { group: "Elektriksel", label: "Nominal enerji", value: `720 Wh · ${SAMPLE_NOTE}` },
      { group: "Yönetim", label: "BMS", value: "Entegre" },
    ],
    compatibility: ["Motor kontrolcüsü gerilim aralığı ile uyum kontrol edilmelidir."],
    warnings: ["Yalnızca uyumlu şarj cihazı ile şarj edilmelidir."],
    pricing: { mode: "price", amount: 15900 },
    stock: "out_of_stock",
    leadTime: null,
    visual: { kind: "slim", cells: 13, accent: "silver" },
    sample: true,
  },
  {
    id: "p-ind-24",
    slug: "endustriyel-guc-paketi-24v",
    name: "Endüstriyel Güç Paketi 24 V",
    shortName: "Endüstriyel 24 V",
    category: "endustriyel",
    summary: "Saha robotları ve hafif endüstriyel ekipman için kesintisiz güç paketi.",
    description: [
      "Saha robotiğinden taşıma ekipmanlarına kadar kesintisiz güç gerektiren sistemler için paket yapısını temsil eder.",
      "Bu ürün örnek olarak tedarik sürecinde durumunda gösterilmektedir.",
    ],
    technology: "LFP (LiFePO₄)",
    nominalVoltage: 25.6,
    energyWh: 2560,
    useCases: ["Saha robotları", "AGV / taşıma", "Endüstriyel ekipman"],
    specs: [
      { group: "Elektriksel", label: "Nominal gerilim", value: `25,6 V · ${SAMPLE_NOTE}` },
      { group: "Elektriksel", label: "Nominal enerji", value: `2,56 kWh · ${SAMPLE_NOTE}` },
      { group: "Yönetim", label: "BMS", value: "Entegre · haberleşme doğrulanacak" },
      { group: "Çevresel", label: "Koruma sınıfı", value: "Doğrulanacak" },
    ],
    compatibility: ["Şarj altyapısı ve haberleşme protokolü proje bazında doğrulanır."],
    warnings: ["Titreşimli ortamlarda montaj talimatına uyulmalıdır."],
    pricing: { mode: "price", amount: 38750 },
    stock: "on_order",
    leadTime: "Tedarik süresi netleştirilecek",
    visual: { kind: "pack", cells: 8, accent: "green" },
    sample: true,
    featured: true,
  },
  {
    id: "p-def-field",
    slug: "saha-tipi-ozel-batarya-sistemi",
    name: "Saha Tipi Özel Batarya Sistemi",
    shortName: "Saha Sistemi",
    category: "savunma",
    summary: "Zorlu saha koşulları için uygulamaya özel tasarlanan batarya sistemleri.",
    description: [
      "Yüksek güvenlik ve güvenilir enerji sürekliliği gerektiren uygulamalar için projeye özel geliştirilen sistemleri temsil eder.",
      "Bu kategoride tüm sistemler mühendislik değerlendirmesi sonrası teklif ile sunulur.",
    ],
    technology: "Uygulamaya göre",
    nominalVoltage: null,
    energyWh: null,
    useCases: ["Saha ekipmanı", "Taşınabilir güç", "Özel platformlar"],
    specs: [
      { group: "Elektriksel", label: "Gerilim / kapasite", value: "Projeye göre" },
      { group: "Çevresel", label: "Çevre koşulları", value: "Gereksinime göre" },
      { group: "Mekanik", label: "Muhafaza", value: "Gereksinime göre" },
    ],
    compatibility: ["Gereksinim dokümanına göre belirlenir."],
    warnings: ["İhracat ve mevzuat gereksinimleri proje bazında değerlendirilir."],
    pricing: { mode: "quote" },
    stock: "on_order",
    leadTime: "Projeye göre",
    visual: { kind: "rugged", accent: "amber" },
    sample: true,
  },
  {
    id: "p-acc-monitor",
    slug: "batarya-izleme-ekrani",
    name: "Batarya İzleme Ekranı",
    shortName: "İzleme Ekranı",
    category: "aksesuar",
    summary: "Şarj durumu, gerilim ve akım bilgisini gösteren izleme ünitesi.",
    description: [
      "Batarya sisteminin anlık durumunu izlemeye yarayan ekran ünitesini temsil eder.",
      "Uyumlu BMS listesi ürün verisi onaylandığında eklenecektir.",
    ],
    technology: "Aksesuar",
    nominalVoltage: null,
    energyWh: null,
    useCases: ["İzleme", "Karavan / mobil yaşam", "Depolama"],
    specs: [
      { group: "Genel", label: "Gösterilen veriler", value: "SoC, gerilim, akım · doğrulanacak" },
      { group: "Genel", label: "Bağlantı", value: "Doğrulanacak" },
    ],
    compatibility: ["BMS haberleşme uyumluluğu doğrulanmalıdır."],
    warnings: [],
    pricing: { mode: "price", amount: 2350 },
    stock: "in_stock",
    leadTime: "Teslimat süresi netleştirilecek",
    visual: { kind: "display", accent: "green" },
    sample: true,
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug) ?? null;
}

export function getProductById(id: string) {
  return products.find((p) => p.id === id) ?? null;
}

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug) ?? null;
}
