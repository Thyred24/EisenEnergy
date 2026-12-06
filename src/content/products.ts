/**
 * ÜRÜN KATALOĞU — ÖRNEK VERİ
 * ─────────────────────────────────────────────────────────────
 * Aşağıdaki ürünlerin TAMAMI arayüzü göstermek için hazırlanmış örnek
 * kayıtlardır. Ürün adları, teknik değerler, fiyatlar ve stok durumları
 * gerçek değildir. Şirketin onaylı ürün verisi geldiğinde bu dosya
 * (veya bağlanacak CMS / veritabanı) güncellenmelidir.
 * `sample: true` olan ürünlerde arayüz her dilde "Örnek ürün" rozetini gösterir.
 * Metinler üç dillidir; localizeProduct(p, locale) düz metinli ürün döndürür.
 */
import { l, type L } from "@/i18n/define";
import type { Locale } from "@/i18n/config";

export type ProductVisualKind = "module" | "rack" | "pack" | "rugged" | "display" | "slim";

export type Pricing =
  | { mode: "price"; amount: number }
  | { mode: "quote" };

export type StockStatus = "in_stock" | "low_stock" | "on_order" | "out_of_stock";
export type CategorySlug = "enerji-depolama" | "mikromobilite" | "endustriyel" | "savunma" | "aksesuar";

export interface ProductSpec { label: string; value: string; group?: string }

/** Arayüzde kullanılan, tek dile çevrilmiş ürün */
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

interface ProductSource extends Omit<Product, "name" | "shortName" | "summary" | "description" | "technology" | "useCases" | "specs" | "compatibility" | "warnings" | "leadTime"> {
  name: L;
  shortName: L;
  summary: L;
  description: L[];
  technology: L;
  useCases: L[];
  specs: { label: L; value: L; group: L }[];
  compatibility: L[];
  warnings: L[];
  leadTime: L | null;
}

const categorySource: { slug: CategorySlug; name: L; description: L }[] = [
  { slug: "enerji-depolama", name: l("Enerji Depolama", "Energy Storage", "Energiespeicher"), description: l("Sabit ve modüler depolama sistemleri", "Stationary and modular storage systems", "Stationäre und modulare Speichersysteme") },
  { slug: "mikromobilite", name: l("Mikromobilite", "Micromobility", "Mikromobilität"), description: l("Hafif ve kompakt şehir içi mobilite paketleri", "Light, compact packs for urban mobility", "Leichte, kompakte Packs für urbane Mobilität") },
  { slug: "endustriyel", name: l("Endüstriyel", "Industrial", "Industrie"), description: l("Kesintisiz güç gerektiren sistemler", "Systems requiring uninterrupted power", "Systeme mit unterbrechungsfreiem Strombedarf") },
  { slug: "savunma", name: l("Savunma & Saha", "Defence & Field", "Verteidigung & Feld"), description: l("Zorlu saha koşulları için özel sistemler", "Custom systems for harsh field conditions", "Spezialsysteme für raue Einsatzbedingungen") },
  { slug: "aksesuar", name: l("İzleme & Aksesuar", "Monitoring & Accessories", "Monitoring & Zubehör"), description: l("İzleme, bağlantı ve tamamlayıcı ekipman", "Monitoring, connectivity and complementary equipment", "Überwachung, Anbindung und Ergänzungsausrüstung") },
];

export const stockLabelsL: Record<StockStatus, L> = {
  in_stock: l("Stokta", "In stock", "Auf Lager"),
  low_stock: l("Sınırlı stok", "Limited stock", "Begrenzter Bestand"),
  on_order: l("Tedarik sürecinde", "Being sourced", "In Beschaffung"),
  out_of_stock: l("Stokta yok", "Out of stock", "Nicht auf Lager"),
};

// Tekrarlanan etiketler
const G = {
  el: l("Elektriksel", "Electrical", "Elektrisch"),
  mgmt: l("Yönetim", "Management", "Management"),
  mech: l("Mekanik", "Mechanical", "Mechanik"),
  env: l("Çevresel", "Environmental", "Umgebung"),
  gen: l("Genel", "General", "Allgemein"),
};
const V = {
  sample: (v: string) => l(`${v} · Örnek değer`, `${v} · Sample value`, `${v} · Beispielwert`),
  tbc: l("Doğrulanacak", "To be confirmed", "Wird bestätigt"),
  byProject: l("Projeye göre", "Per project", "Projektabhängig"),
  byReq: l("Gereksinime göre", "Per requirement", "Nach Anforderung"),
  leadTbc: l("Teslimat süresi netleştirilecek", "Delivery time to be confirmed", "Lieferzeit wird noch festgelegt"),
  supplyTbc: l("Tedarik süresi netleştirilecek", "Sourcing time to be confirmed", "Beschaffungszeit wird noch festgelegt"),
  lfp: l("LFP (LiFePO₄)", "LFP (LiFePO₄)", "LFP (LiFePO₄)"),
  nmc: l("Li-ion (NMC)", "Li-ion (NMC)", "Li-Ion (NMC)"),
};
const spec = (group: L, label: L, value: L) => ({ group, label, value });

const source: ProductSource[] = [
  {
    id: "p-ess-48",
    slug: "moduler-depolama-modulu-48v",
    name: l("Modüler Depolama Modülü 48 V", "Modular Storage Module 48 V", "Modulares Speichermodul 48 V"),
    shortName: l("ESS Modül 48 V", "ESS Module 48 V", "ESS-Modul 48 V"),
    category: "enerji-depolama",
    summary: l("Ev ve küçük ticari depolama sistemleri için istiflenebilir LFP modül yapısı.", "Stackable LFP module design for home and small commercial storage systems.", "Stapelbares LFP-Moduldesign für Heim- und kleine Gewerbespeicher."),
    description: [
      l("Sabit enerji depolama uygulamaları için tasarlanan modüler yapı; birden fazla modülün paralel bağlanarak kapasitenin büyütülebildiği sistemleri temsil eder.", "A modular design for stationary energy storage, representing systems whose capacity can be increased by connecting several modules in parallel.", "Ein modularer Aufbau für stationäre Energiespeicher, der Systeme darstellt, deren Kapazität durch Parallelschaltung mehrerer Module erweitert werden kann."),
      l("Bu sayfadaki teknik değerler örnek amaçlıdır. Onaylı ürün verisi eklendiğinde teknik tablo otomatik olarak güncellenecektir.", "The technical values on this page are for illustration only. The specification table will update once approved product data is added.", "Die technischen Werte auf dieser Seite dienen nur der Veranschaulichung. Die Tabelle wird aktualisiert, sobald freigegebene Produktdaten vorliegen."),
    ],
    technology: V.lfp,
    nominalVoltage: 51.2,
    energyWh: 5120,
    useCases: [l("Güneş enerjisi depolama", "Solar storage", "Solarspeicher"), l("Yedek güç", "Backup power", "Notstrom"), l("Küçük ticari", "Small commercial", "Kleingewerbe")],
    specs: [
      spec(G.el, l("Nominal gerilim", "Nominal voltage", "Nennspannung"), V.sample("51,2 V")),
      spec(G.el, l("Nominal enerji", "Nominal energy", "Nennenergie"), V.sample("5,12 kWh")),
      spec(G.el, l("Hücre kimyası", "Cell chemistry", "Zellchemie"), l("LFP", "LFP", "LFP")),
      spec(G.mgmt, l("BMS", "BMS", "BMS"), l("Entegre · iletişim protokolü doğrulanacak", "Integrated · communication protocol to be confirmed", "Integriert · Kommunikationsprotokoll wird bestätigt")),
      spec(G.mech, l("Montaj", "Mounting", "Montage"), l("Raf / zemin · doğrulanacak", "Rack / floor · to be confirmed", "Rack / Boden · wird bestätigt")),
      spec(G.env, l("Kullanım ortamı", "Operating environment", "Einsatzumgebung"), l("İç mekân · doğrulanacak", "Indoor · to be confirmed", "Innenbereich · wird bestätigt")),
    ],
    compatibility: [
      l("İnverter uyumluluğu ürün verisi onaylandığında listelenecektir.", "Inverter compatibility will be listed once product data is approved.", "Die Wechselrichter-Kompatibilität wird nach Freigabe der Produktdaten aufgeführt."),
      l("Paralel bağlantı sınırı mühendislik onayına tabidir.", "The parallel connection limit is subject to engineering approval.", "Die Grenze für Parallelschaltung unterliegt der technischen Freigabe."),
    ],
    warnings: [
      l("Kurulum yetkili kişilerce yapılmalıdır.", "Installation must be carried out by qualified personnel.", "Die Installation muss durch Fachpersonal erfolgen."),
      l("Şarj sıcaklık aralığı ürün veri sayfasında belirtilecektir.", "The charging temperature range will be given in the product datasheet.", "Der Ladetemperaturbereich wird im Datenblatt angegeben."),
    ],
    pricing: { mode: "price", amount: 64900 },
    stock: "in_stock",
    leadTime: V.leadTbc,
    visual: { kind: "module", cells: 16, accent: "green" },
    sample: true,
    featured: true,
  },
  {
    id: "p-ess-rack",
    slug: "raf-tipi-depolama-kabini",
    name: l("Raf Tipi Depolama Kabini", "Rack-Type Storage Cabinet", "Rack-Speicherschrank"),
    shortName: l("Raf Kabini", "Rack Cabinet", "Rack-Schrank"),
    category: "enerji-depolama",
    summary: l("Projeye özel boyutlandırılan, çoklu modül barındıran depolama kabini.", "A multi-module storage cabinet sized for each project.", "Ein projektspezifisch dimensionierter Speicherschrank mit mehreren Modulen."),
    description: [
      l("Ticari ve endüstriyel tesislerde, ihtiyaca göre modül sayısı belirlenen kabin tipi depolama sistemlerini temsil eder.", "Represents cabinet-type storage systems for commercial and industrial sites, with the number of modules set by demand.", "Stellt schrankbasierte Speichersysteme für Gewerbe- und Industriestandorte dar, deren Modulanzahl sich nach dem Bedarf richtet."),
      l("Kapasite ve yapılandırma projeye göre belirlendiği için fiyat teklif ile verilir.", "As capacity and configuration depend on the project, pricing is provided by quotation.", "Da Kapazität und Konfiguration projektabhängig sind, erfolgt die Preisangabe per Angebot."),
    ],
    technology: V.lfp,
    nominalVoltage: null,
    energyWh: null,
    useCases: [l("Ticari depolama", "Commercial storage", "Gewerbespeicher"), l("Tepe yük yönetimi", "Peak shaving", "Spitzenlastmanagement"), l("Yedek güç", "Backup power", "Notstrom")],
    specs: [
      spec(G.el, l("Sistem gerilimi", "System voltage", "Systemspannung"), V.byProject),
      spec(G.el, l("Kapasite", "Capacity", "Kapazität"), V.byProject),
      spec(G.mgmt, l("İzleme", "Monitoring", "Überwachung"), V.byProject),
      spec(G.mech, l("Kabin", "Cabinet", "Schrank"), V.byProject),
    ],
    compatibility: [l("Uyumluluk proje kapsamında mühendislik ekibince belirlenir.", "Compatibility is determined by the engineering team within the project.", "Die Kompatibilität wird im Projekt vom Engineering-Team festgelegt.")],
    warnings: [l("Saha keşfi ve mühendislik onayı gerektirir.", "Requires a site survey and engineering approval.", "Erfordert eine Vor-Ort-Begehung und technische Freigabe.")],
    pricing: { mode: "quote" },
    stock: "on_order",
    leadTime: V.byProject,
    visual: { kind: "rack", accent: "silver" },
    sample: true,
    featured: true,
  },
  {
    id: "p-mm-36",
    slug: "mikromobilite-paketi-36v",
    name: l("Mikromobilite Batarya Paketi 36 V", "Micromobility Battery Pack 36 V", "Mikromobilitäts-Batteriepack 36 V"),
    shortName: l("Mobilite 36 V", "Mobility 36 V", "Mobilität 36 V"),
    category: "mikromobilite",
    summary: l("Şehir içi hafif araçlar için dengeli, kompakt lityum paket.", "A balanced, compact lithium pack for light urban vehicles.", "Ein ausgewogenes, kompaktes Lithium-Pack für leichte Stadtfahrzeuge."),
    description: [
      l("Günlük yoğun kullanıma dayanıklı, hafif ve kompakt paket yapısını temsil eder.", "Represents a light, compact pack design built for heavy daily use.", "Stellt ein leichtes, kompaktes Packdesign für intensive tägliche Nutzung dar."),
      l("Konnektör tipi, boyut ve kontrolcü uyumluluğu ürün verisi onaylandığında eklenecektir.", "Connector type, dimensions and controller compatibility will be added once product data is approved.", "Steckertyp, Abmessungen und Controller-Kompatibilität werden nach Freigabe der Produktdaten ergänzt."),
    ],
    technology: V.nmc,
    nominalVoltage: 36,
    energyWh: 504,
    useCases: [l("E-scooter", "E-scooter", "E-Scooter"), l("E-bisiklet", "E-bike", "E-Bike"), l("Hafif taşıma", "Light transport", "Leichttransport")],
    specs: [
      spec(G.el, l("Nominal gerilim", "Nominal voltage", "Nennspannung"), V.sample("36 V")),
      spec(G.el, l("Nominal enerji", "Nominal energy", "Nennenergie"), V.sample("504 Wh")),
      spec(G.el, l("Hücre formatı", "Cell format", "Zellformat"), l("Silindirik · doğrulanacak", "Cylindrical · to be confirmed", "Zylindrisch · wird bestätigt")),
      spec(G.mgmt, l("BMS", "BMS", "BMS"), l("Entegre", "Integrated", "Integriert")),
      spec(G.mech, l("Konnektör", "Connector", "Steckverbinder"), V.tbc),
    ],
    compatibility: [l("Motor kontrolcüsü gerilim aralığı ile uyum kontrol edilmelidir.", "Compatibility with the motor controller's voltage range must be checked.", "Die Kompatibilität mit dem Spannungsbereich des Motorcontrollers ist zu prüfen.")],
    warnings: [l("Yalnızca uyumlu şarj cihazı ile şarj edilmelidir.", "Charge only with a compatible charger.", "Nur mit einem kompatiblen Ladegerät laden.")],
    pricing: { mode: "price", amount: 11450 },
    stock: "low_stock",
    leadTime: V.leadTbc,
    visual: { kind: "slim", cells: 10, accent: "green" },
    sample: true,
    featured: true,
  },
  {
    id: "p-mm-48",
    slug: "mikromobilite-paketi-48v",
    name: l("Mikromobilite Batarya Paketi 48 V", "Micromobility Battery Pack 48 V", "Mikromobilitäts-Batteriepack 48 V"),
    shortName: l("Mobilite 48 V", "Mobility 48 V", "Mobilität 48 V"),
    category: "mikromobilite",
    summary: l("Daha yüksek güç isteyen hafif araçlar için 48 V paket yapısı.", "A 48 V pack design for light vehicles that need more power.", "Ein 48-V-Packdesign für leichte Fahrzeuge mit höherem Leistungsbedarf."),
    description: [
      l("Daha yüksek motor gücü gerektiren hafif araçlar için paket yapısını temsil eder.", "Represents a pack design for light vehicles requiring higher motor power.", "Stellt ein Packdesign für leichte Fahrzeuge mit höherer Motorleistung dar."),
      l("Bu ürün örnek olarak stokta yok durumunda gösterilmektedir.", "This product is shown as out of stock for illustration.", "Dieses Produkt wird zur Veranschaulichung als nicht vorrätig angezeigt."),
    ],
    technology: V.nmc,
    nominalVoltage: 48,
    energyWh: 720,
    useCases: [l("E-scooter", "E-scooter", "E-Scooter"), l("Kargo bisikleti", "Cargo bike", "Lastenrad")],
    specs: [
      spec(G.el, l("Nominal gerilim", "Nominal voltage", "Nennspannung"), V.sample("48 V")),
      spec(G.el, l("Nominal enerji", "Nominal energy", "Nennenergie"), V.sample("720 Wh")),
      spec(G.mgmt, l("BMS", "BMS", "BMS"), l("Entegre", "Integrated", "Integriert")),
    ],
    compatibility: [l("Motor kontrolcüsü gerilim aralığı ile uyum kontrol edilmelidir.", "Compatibility with the motor controller's voltage range must be checked.", "Die Kompatibilität mit dem Spannungsbereich des Motorcontrollers ist zu prüfen.")],
    warnings: [l("Yalnızca uyumlu şarj cihazı ile şarj edilmelidir.", "Charge only with a compatible charger.", "Nur mit einem kompatiblen Ladegerät laden.")],
    pricing: { mode: "price", amount: 15900 },
    stock: "out_of_stock",
    leadTime: null,
    visual: { kind: "slim", cells: 13, accent: "silver" },
    sample: true,
  },
  {
    id: "p-ind-24",
    slug: "endustriyel-guc-paketi-24v",
    name: l("Endüstriyel Güç Paketi 24 V", "Industrial Power Pack 24 V", "Industrie-Powerpack 24 V"),
    shortName: l("Endüstriyel 24 V", "Industrial 24 V", "Industrie 24 V"),
    category: "endustriyel",
    summary: l("Saha robotları ve hafif endüstriyel ekipman için kesintisiz güç paketi.", "An uninterrupted power pack for field robots and light industrial equipment.", "Ein Powerpack für unterbrechungsfreie Versorgung von Feldrobotern und leichter Industrietechnik."),
    description: [
      l("Saha robotiğinden taşıma ekipmanlarına kadar kesintisiz güç gerektiren sistemler için paket yapısını temsil eder.", "Represents a pack design for systems that need uninterrupted power, from field robotics to handling equipment.", "Stellt ein Packdesign für Systeme mit unterbrechungsfreiem Strombedarf dar – von Feldrobotik bis Fördertechnik."),
      l("Bu ürün örnek olarak tedarik sürecinde durumunda gösterilmektedir.", "This product is shown as being sourced for illustration.", "Dieses Produkt wird zur Veranschaulichung als in Beschaffung angezeigt."),
    ],
    technology: V.lfp,
    nominalVoltage: 25.6,
    energyWh: 2560,
    useCases: [l("Saha robotları", "Field robots", "Feldroboter"), l("AGV / taşıma", "AGV / handling", "FTS / Fördertechnik"), l("Endüstriyel ekipman", "Industrial equipment", "Industrieausrüstung")],
    specs: [
      spec(G.el, l("Nominal gerilim", "Nominal voltage", "Nennspannung"), V.sample("25,6 V")),
      spec(G.el, l("Nominal enerji", "Nominal energy", "Nennenergie"), V.sample("2,56 kWh")),
      spec(G.mgmt, l("BMS", "BMS", "BMS"), l("Entegre · haberleşme doğrulanacak", "Integrated · communication to be confirmed", "Integriert · Kommunikation wird bestätigt")),
      spec(G.env, l("Koruma sınıfı", "Protection rating", "Schutzart"), V.tbc),
    ],
    compatibility: [l("Şarj altyapısı ve haberleşme protokolü proje bazında doğrulanır.", "Charging infrastructure and communication protocol are verified per project.", "Ladeinfrastruktur und Kommunikationsprotokoll werden projektbezogen geprüft.")],
    warnings: [l("Titreşimli ortamlarda montaj talimatına uyulmalıdır.", "Follow the mounting instructions in environments with vibration.", "In vibrationsbelasteten Umgebungen ist die Montageanleitung zu beachten.")],
    pricing: { mode: "price", amount: 38750 },
    stock: "on_order",
    leadTime: V.supplyTbc,
    visual: { kind: "pack", cells: 8, accent: "green" },
    sample: true,
    featured: true,
  },
  {
    id: "p-def-field",
    slug: "saha-tipi-ozel-batarya-sistemi",
    name: l("Saha Tipi Özel Batarya Sistemi", "Custom Field Battery System", "Kundenspezifisches Feld-Batteriesystem"),
    shortName: l("Saha Sistemi", "Field System", "Feldsystem"),
    category: "savunma",
    summary: l("Zorlu saha koşulları için uygulamaya özel tasarlanan batarya sistemleri.", "Application-specific battery systems designed for harsh field conditions.", "Anwendungsspezifische Batteriesysteme für raue Einsatzbedingungen."),
    description: [
      l("Yüksek güvenlik ve güvenilir enerji sürekliliği gerektiren uygulamalar için projeye özel geliştirilen sistemleri temsil eder.", "Represents systems developed per project for applications that require high safety and reliable energy continuity.", "Stellt projektspezifisch entwickelte Systeme für Anwendungen mit hohen Sicherheits- und Verfügbarkeitsanforderungen dar."),
      l("Bu kategoride tüm sistemler mühendislik değerlendirmesi sonrası teklif ile sunulur.", "All systems in this category are offered by quotation after an engineering assessment.", "Alle Systeme dieser Kategorie werden nach technischer Bewertung per Angebot angeboten."),
    ],
    technology: l("Uygulamaya göre", "Application-dependent", "Anwendungsabhängig"),
    nominalVoltage: null,
    energyWh: null,
    useCases: [l("Saha ekipmanı", "Field equipment", "Feldausrüstung"), l("Taşınabilir güç", "Portable power", "Mobile Stromversorgung"), l("Özel platformlar", "Special platforms", "Spezialplattformen")],
    specs: [
      spec(G.el, l("Gerilim / kapasite", "Voltage / capacity", "Spannung / Kapazität"), V.byProject),
      spec(G.env, l("Çevre koşulları", "Environmental conditions", "Umgebungsbedingungen"), V.byReq),
      spec(G.mech, l("Muhafaza", "Enclosure", "Gehäuse"), V.byReq),
    ],
    compatibility: [l("Gereksinim dokümanına göre belirlenir.", "Determined by the requirements document.", "Wird anhand des Lastenhefts festgelegt.")],
    warnings: [l("İhracat ve mevzuat gereksinimleri proje bazında değerlendirilir.", "Export and regulatory requirements are assessed per project.", "Export- und regulatorische Anforderungen werden projektbezogen bewertet.")],
    pricing: { mode: "quote" },
    stock: "on_order",
    leadTime: V.byProject,
    visual: { kind: "rugged", accent: "amber" },
    sample: true,
  },
  {
    id: "p-acc-monitor",
    slug: "batarya-izleme-ekrani",
    name: l("Batarya İzleme Ekranı", "Battery Monitoring Display", "Batterie-Überwachungsdisplay"),
    shortName: l("İzleme Ekranı", "Monitoring Display", "Überwachungsdisplay"),
    category: "aksesuar",
    summary: l("Şarj durumu, gerilim ve akım bilgisini gösteren izleme ünitesi.", "A monitoring unit showing state of charge, voltage and current.", "Eine Überwachungseinheit für Ladezustand, Spannung und Strom."),
    description: [
      l("Batarya sisteminin anlık durumunu izlemeye yarayan ekran ünitesini temsil eder.", "Represents a display unit for monitoring the battery system's live status.", "Stellt eine Displayeinheit zur Überwachung des aktuellen Batteriezustands dar."),
      l("Uyumlu BMS listesi ürün verisi onaylandığında eklenecektir.", "The list of compatible BMS units will be added once product data is approved.", "Die Liste kompatibler BMS wird nach Freigabe der Produktdaten ergänzt."),
    ],
    technology: l("Aksesuar", "Accessory", "Zubehör"),
    nominalVoltage: null,
    energyWh: null,
    useCases: [l("İzleme", "Monitoring", "Überwachung"), l("Karavan / mobil yaşam", "Caravan / mobile living", "Wohnmobil / mobiles Wohnen"), l("Depolama", "Storage", "Speicher")],
    specs: [
      spec(G.gen, l("Gösterilen veriler", "Displayed data", "Angezeigte Daten"), l("SoC, gerilim, akım · doğrulanacak", "SoC, voltage, current · to be confirmed", "SoC, Spannung, Strom · wird bestätigt")),
      spec(G.gen, l("Bağlantı", "Connectivity", "Anbindung"), V.tbc),
    ],
    compatibility: [l("BMS haberleşme uyumluluğu doğrulanmalıdır.", "BMS communication compatibility must be verified.", "Die BMS-Kommunikationskompatibilität ist zu prüfen.")],
    warnings: [],
    pricing: { mode: "price", amount: 2350 },
    stock: "in_stock",
    leadTime: V.leadTbc,
    visual: { kind: "display", accent: "green" },
    sample: true,
  },
];

export function localizeProduct(p: ProductSource, loc: Locale): Product {
  return {
    ...p,
    name: p.name[loc],
    shortName: p.shortName[loc],
    summary: p.summary[loc],
    description: p.description.map((d) => d[loc]),
    technology: p.technology[loc],
    useCases: p.useCases.map((u) => u[loc]),
    specs: p.specs.map((s) => ({ group: s.group[loc], label: s.label[loc], value: s.value[loc] })),
    compatibility: p.compatibility.map((c) => c[loc]),
    warnings: p.warnings.map((w) => w[loc]),
    leadTime: p.leadTime ? p.leadTime[loc] : null,
  };
}

/** Dil bağımsız kimlik/slug listesi (sunucu doğrulaması, site haritası) */
export const productIndex = source.map((p) => ({ id: p.id, slug: p.slug }));
export function getProducts(locale: Locale): Product[] { return source.map((p) => localizeProduct(p, locale)); }
export function getProduct(slug: string, locale: Locale): Product | null {
  const p = source.find((x) => x.slug === slug);
  return p ? localizeProduct(p, locale) : null;
}
export function getProductById(id: string, locale: Locale): Product | null {
  const p = source.find((x) => x.id === id);
  return p ? localizeProduct(p, locale) : null;
}

export function getCategories(locale: Locale) {
  return categorySource.map((c) => ({ slug: c.slug, name: c.name[locale], description: c.description[locale] }));
}
export function getCategory(slug: string, locale: Locale) {
  return getCategories(locale).find((c) => c.slug === slug) ?? null;
}
export const categorySlugs = categorySource.map((c) => c.slug);
export function stockLabel(s: StockStatus, locale: Locale) { return stockLabelsL[s][locale]; }
