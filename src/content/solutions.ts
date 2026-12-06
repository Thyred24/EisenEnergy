/**
 * Kullanım alanları — eisenenergy.com üzerinde yayımlanan dört odak alanı
 * temel alınmıştır. Alt başlıklardaki ayrıntılar genel uygulama bilgisidir;
 * şirketin gerçek hizmet kapsamına göre düzenlenmelidir.
 * Metinler üç dillidir (tr / en / de); getSolutions(locale) düz metinli liste döndürür.
 */
import { l, type L } from "@/i18n/define";
import type { Locale } from "@/i18n/config";

export type SolutionIcon = "storage" | "mobility" | "shield" | "factory";

interface SolutionSource {
  slug: string;
  icon: SolutionIcon;
  name: L;
  /** eisenenergy.com'daki tanıtım cümlesi */
  lead: L;
  intro: L;
  applications: L[];
  priorities: { title: L; text: L }[];
  questions: L[];
  productCategory: string;
  builderUseCase: string;
}

export interface Solution {
  slug: string;
  name: string;
  icon: SolutionIcon;
  lead: string;
  intro: string;
  applications: string[];
  priorities: { title: string; text: string }[];
  questions: string[];
  productCategory: string;
  builderUseCase: string;
}

const source: SolutionSource[] = [
  {
    slug: "enerji-depolama-sistemleri",
    icon: "storage",
    name: l("Enerji Depolama Sistemleri", "Energy Storage Systems", "Energiespeichersysteme"),
    lead: l(
      "Yüksek çevrim ömrü ve akıllı yönetim mimarisine sahip sabit ve modüler lityum depolama çözümleri.",
      "Stationary and modular lithium storage solutions with long cycle life and an intelligent management architecture.",
      "Stationäre und modulare Lithium-Speicherlösungen mit hoher Zyklenlebensdauer und intelligenter Managementarchitektur.",
    ),
    intro: l(
      "Güneş enerjisi, yedek güç ve tüketim yönetimi gibi sabit uygulamalarda enerjiyi güvenle depolamak; sistemin gerilim, kapasite ve güç ihtiyacını doğru belirlemekle başlar.",
      "Storing energy safely in stationary applications such as solar, backup power and load management starts with correctly defining the system's voltage, capacity and power requirements.",
      "Energie in stationären Anwendungen wie Photovoltaik, Notstrom und Lastmanagement sicher zu speichern, beginnt mit der richtigen Bestimmung von Spannung, Kapazität und Leistungsbedarf des Systems.",
    ),
    applications: [
      l("Güneş enerjisi ile depolama", "Solar energy storage", "Solarstromspeicherung"),
      l("Kesintiye karşı yedek güç", "Backup power for outages", "Notstrom bei Netzausfall"),
      l("Karavan ve mobil yaşam", "Caravans and mobile living", "Wohnmobile und mobiles Wohnen"),
      l("Ticari tesislerde depolama", "Storage for commercial sites", "Speicher für Gewerbestandorte"),
    ],
    priorities: [
      { title: l("Uzun çevrim ömrü", "Long cycle life", "Hohe Zyklenlebensdauer"), text: l("Günlük şarj–deşarj döngülerinde kapasitenin korunması için kimya ve kullanım derinliği birlikte değerlendirilir.", "Chemistry and depth of discharge are assessed together to preserve capacity across daily charge–discharge cycles.", "Zellchemie und Entladetiefe werden gemeinsam bewertet, um die Kapazität über tägliche Lade-Entlade-Zyklen zu erhalten.") },
      { title: l("Akıllı yönetim", "Intelligent management", "Intelligentes Management"), text: l("BMS; hücre dengesini, sıcaklığı ve akım sınırlarını izleyerek sistemi korur.", "The BMS protects the system by monitoring cell balance, temperature and current limits.", "Das BMS schützt das System, indem es Zellbalance, Temperatur und Stromgrenzen überwacht.") },
      { title: l("Modüler büyüme", "Modular growth", "Modulares Wachstum"), text: l("İhtiyaç arttıkça kapasitenin genişletilebileceği yapı tercih edilir.", "A structure that allows capacity to grow with demand is preferred.", "Bevorzugt wird ein Aufbau, dessen Kapazität mit dem Bedarf erweitert werden kann.") },
    ],
    questions: [
      l("Günlük enerji tüketiminiz (kWh) nedir?", "What is your daily energy consumption (kWh)?", "Wie hoch ist Ihr täglicher Energieverbrauch (kWh)?"),
      l("Kaç saat / gün otonomi istiyorsunuz?", "How many hours / days of autonomy do you need?", "Wie viele Stunden / Tage Autonomie benötigen Sie?"),
      l("Şarj kaynağı şebeke mi, güneş mi?", "Is the charging source the grid or solar?", "Wird aus dem Netz oder per Solar geladen?"),
    ],
    productCategory: "enerji-depolama",
    builderUseCase: "ess",
  },
  {
    slug: "mikromobilite",
    icon: "mobility",
    name: l("Mikromobilite", "Micromobility", "Mikromobilität"),
    lead: l(
      "Şehir içi mobilite için hafif, dengeli ve günlük yoğun kullanıma dayanıklı kompakt lityum paketler.",
      "Light, balanced and compact lithium packs built for heavy daily use in urban mobility.",
      "Leichte, ausgewogene und kompakte Lithium-Packs für die intensive tägliche Nutzung in der urbanen Mobilität.",
    ),
    intro: l(
      "Hafif elektrikli araçlarda batarya; menzil, ağırlık, boyut ve motor kontrolcüsü uyumluluğu arasında doğru dengeyi kurmalıdır.",
      "In light electric vehicles, the battery must strike the right balance between range, weight, size and motor-controller compatibility.",
      "In leichten Elektrofahrzeugen muss die Batterie die richtige Balance zwischen Reichweite, Gewicht, Größe und Kompatibilität mit dem Motorcontroller finden.",
    ),
    applications: [
      l("E-scooter", "E-scooters", "E-Scooter"),
      l("E-bisiklet ve kargo bisikleti", "E-bikes and cargo bikes", "E-Bikes und Lastenräder"),
      l("Hafif taşıma araçları", "Light transport vehicles", "Leichte Transportfahrzeuge"),
      l("Paylaşımlı mobilite filoları", "Shared mobility fleets", "Sharing-Flotten"),
    ],
    priorities: [
      { title: l("Hafif ve kompakt", "Light and compact", "Leicht und kompakt"), text: l("Enerji yoğunluğu ve paket geometrisi araç tasarımıyla birlikte ele alınır.", "Energy density and pack geometry are considered together with the vehicle design.", "Energiedichte und Packgeometrie werden zusammen mit dem Fahrzeugdesign betrachtet.") },
      { title: l("Dayanıklılık", "Durability", "Robustheit"), text: l("Titreşim, darbe ve günlük yoğun şarj döngüleri tasarımda dikkate alınır.", "Vibration, impact and frequent daily charge cycles are taken into account in the design.", "Vibrationen, Stöße und häufige tägliche Ladezyklen werden im Design berücksichtigt.") },
      { title: l("Uyumluluk", "Compatibility", "Kompatibilität"), text: l("Kontrolcü gerilim aralığı, konnektör ve şarj cihazı uyumu doğrulanır.", "Controller voltage range, connector and charger compatibility are verified.", "Spannungsbereich des Controllers, Steckverbinder und Ladegerät-Kompatibilität werden geprüft.") },
    ],
    questions: [
      l("Motor ve kontrolcü gerilimi nedir?", "What is the motor and controller voltage?", "Welche Spannung haben Motor und Controller?"),
      l("Hedef menzil ve araç ağırlığı nedir?", "What are the target range and vehicle weight?", "Welche Zielreichweite und welches Fahrzeuggewicht?"),
      l("Paket için ayrılan hacim ne kadar?", "How much space is available for the pack?", "Wie viel Bauraum steht für das Pack zur Verfügung?"),
    ],
    productCategory: "mikromobilite",
    builderUseCase: "micromobility",
  },
  {
    slug: "savunma-sanayi",
    icon: "shield",
    name: l("Savunma Sanayi", "Defence Industry", "Verteidigungsindustrie"),
    lead: l(
      "Zorlu saha koşulları, yüksek güvenlik ve güvenilir enerji sürekliliği odaklı özel batarya sistemleri.",
      "Custom battery systems focused on harsh field conditions, high safety and reliable energy continuity.",
      "Kundenspezifische Batteriesysteme mit Fokus auf raue Einsatzbedingungen, hohe Sicherheit und zuverlässige Energieverfügbarkeit.",
    ),
    intro: l(
      "Saha ve platform uygulamalarında batarya sistemleri; geniş sıcaklık aralığı, titreşim ve güvenlik gereksinimleri altında öngörülebilir çalışmalıdır.",
      "In field and platform applications, battery systems must perform predictably across wide temperature ranges, vibration and safety requirements.",
      "In Feld- und Plattformanwendungen müssen Batteriesysteme über weite Temperaturbereiche, unter Vibration und bei hohen Sicherheitsanforderungen berechenbar arbeiten.",
    ),
    applications: [
      l("Taşınabilir saha ekipmanı", "Portable field equipment", "Tragbare Feldausrüstung"),
      l("Platform güç sistemleri", "Platform power systems", "Plattform-Stromversorgung"),
      l("Haberleşme ve gözetleme ekipmanı", "Communication and surveillance equipment", "Kommunikations- und Überwachungstechnik"),
      l("Özel gereksinimli projeler", "Projects with special requirements", "Projekte mit besonderen Anforderungen"),
    ],
    priorities: [
      { title: l("Güvenlik önce", "Safety first", "Sicherheit zuerst"), text: l("Koruma katmanları ve arıza senaryoları proje başında tanımlanır.", "Protection layers and failure scenarios are defined at the start of the project.", "Schutzebenen und Fehlerszenarien werden zu Projektbeginn definiert.") },
      { title: l("Saha dayanımı", "Field ruggedness", "Feldtauglichkeit"), text: l("Çevresel koşullar gereksinim dokümanından tasarıma aktarılır.", "Environmental conditions are carried from the requirements document into the design.", "Umgebungsbedingungen werden aus dem Lastenheft in das Design übertragen.") },
      { title: l("Enerji sürekliliği", "Energy continuity", "Energieverfügbarkeit"), text: l("Kritik yüklerde kesintisiz çalışma için yedeklilik değerlendirilir.", "Redundancy is evaluated for uninterrupted operation of critical loads.", "Für den unterbrechungsfreien Betrieb kritischer Lasten wird Redundanz bewertet.") },
    ],
    questions: [
      l("Çalışma sıcaklık aralığı nedir?", "What is the operating temperature range?", "Welcher Betriebstemperaturbereich gilt?"),
      l("Hangi standart veya şartnameye uyum gerekiyor?", "Which standard or specification must be met?", "Welche Norm oder Spezifikation muss erfüllt werden?"),
      l("Kritik yük ve çalışma süresi nedir?", "What are the critical load and runtime?", "Wie hoch sind kritische Last und Laufzeit?"),
    ],
    productCategory: "savunma",
    builderUseCase: "defense",
  },
  {
    slug: "endustriyel-uygulamalar",
    icon: "factory",
    name: l("Endüstriyel Uygulamalar", "Industrial Applications", "Industrielle Anwendungen"),
    lead: l(
      "Saha robotiğinden ağır iş ekipmanlarına kadar kesintisiz güç gerektiren sistemler için özel lityum çözümler.",
      "Custom lithium solutions for systems that need uninterrupted power, from field robotics to heavy-duty equipment.",
      "Maßgeschneiderte Lithiumlösungen für Systeme mit unterbrechungsfreiem Strombedarf – von Feldrobotik bis zu Schwerlastgeräten.",
    ),
    intro: l(
      "Endüstriyel ekipmanlarda batarya; vardiya düzeni, tepe güç talepleri ve şarj altyapısıyla birlikte tasarlandığında verimli çalışır.",
      "In industrial equipment, a battery performs efficiently when it is designed together with shift patterns, peak power demands and the charging infrastructure.",
      "In Industrieanlagen arbeitet eine Batterie effizient, wenn sie zusammen mit Schichtmodell, Spitzenleistungsbedarf und Ladeinfrastruktur ausgelegt wird.",
    ),
    applications: [
      l("Saha robotları", "Field robots", "Feldroboter"),
      l("AGV ve iç lojistik", "AGVs and intralogistics", "FTS und Intralogistik"),
      l("Ağır iş ekipmanları", "Heavy-duty equipment", "Schwerlastgeräte"),
      l("Kesintisiz güç gerektiren sistemler", "Systems requiring uninterrupted power", "Systeme mit unterbrechungsfreiem Strombedarf"),
    ],
    priorities: [
      { title: l("Yüksek güç", "High power", "Hohe Leistung"), text: l("Tepe akımlar ve sürekli yük profili birlikte değerlendirilir.", "Peak currents and the continuous load profile are evaluated together.", "Spitzenströme und Dauerlastprofil werden gemeinsam bewertet.") },
      { title: l("Vardiyaya uygun şarj", "Shift-compatible charging", "Schichtgerechtes Laden"), text: l("Fırsat şarjı ve şarj süresi operasyon planına göre belirlenir.", "Opportunity charging and charge time are set according to the operating plan.", "Zwischenladen und Ladedauer werden nach dem Betriebsplan festgelegt.") },
      { title: l("Entegrasyon", "Integration", "Integration"), text: l("Ekipmanla haberleşme ve izleme gereksinimleri tanımlanır.", "Communication and monitoring requirements with the equipment are defined.", "Kommunikations- und Überwachungsanforderungen an das Gerät werden definiert.") },
    ],
    questions: [
      l("Ekipmanın sürekli ve tepe gücü nedir?", "What are the equipment's continuous and peak power?", "Wie hoch sind Dauer- und Spitzenleistung des Geräts?"),
      l("Vardiya süresi ve şarj fırsatları nelerdir?", "What are the shift length and charging opportunities?", "Wie lang sind die Schichten und welche Lademöglichkeiten gibt es?"),
      l("Ortam koşulları (toz, nem, titreşim) nasıl?", "What are the ambient conditions (dust, humidity, vibration)?", "Welche Umgebungsbedingungen (Staub, Feuchte, Vibration) herrschen?"),
    ],
    productCategory: "endustriyel",
    builderUseCase: "industrial",
  },
];

const pick = (s: SolutionSource, loc: Locale): Solution => ({
  slug: s.slug,
  icon: s.icon,
  name: s.name[loc],
  lead: s.lead[loc],
  intro: s.intro[loc],
  applications: s.applications.map((a) => a[loc]),
  priorities: s.priorities.map((p) => ({ title: p.title[loc], text: p.text[loc] })),
  questions: s.questions.map((q) => q[loc]),
  productCategory: s.productCategory,
  builderUseCase: s.builderUseCase,
});

export const solutionSlugs = source.map((s) => s.slug);
export function getSolutions(locale: Locale): Solution[] {
  return source.map((s) => pick(s, locale));
}
export function getSolution(slug: string, locale: Locale): Solution | null {
  const s = source.find((x) => x.slug === slug);
  return s ? pick(s, locale) : null;
}
