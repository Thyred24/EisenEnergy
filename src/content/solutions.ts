/**
 * Kullanım alanları — eisenenergy.com üzerinde yayımlanan dört odak alanı
 * temel alınmıştır. Alt başlıklardaki ayrıntılar genel uygulama bilgisidir;
 * şirketin gerçek hizmet kapsamına göre düzenlenmelidir.
 */
export type SolutionIcon = "storage" | "mobility" | "shield" | "factory";

export interface Solution {
  slug: string;
  name: string;
  icon: SolutionIcon;
  /** eisenenergy.com'daki tanıtım cümlesi */
  lead: string;
  intro: string;
  applications: string[];
  priorities: { title: string; text: string }[];
  questions: string[];
  productCategory: string;
  builderUseCase: string;
  status?: string;
}

export const solutions: Solution[] = [
  {
    slug: "enerji-depolama-sistemleri",
    name: "Enerji Depolama Sistemleri",
    icon: "storage",
    lead: "Yüksek çevrim ömrü ve akıllı yönetim mimarisine sahip sabit ve modüler lityum depolama çözümleri.",
    intro:
      "Güneş enerjisi, yedek güç ve tüketim yönetimi gibi sabit uygulamalarda enerjiyi güvenle depolamak; sistemin gerilim, kapasite ve güç ihtiyacını doğru belirlemekle başlar.",
    applications: ["Güneş enerjisi ile depolama", "Kesintiye karşı yedek güç", "Karavan ve mobil yaşam", "Ticari tesislerde depolama"],
    priorities: [
      { title: "Uzun çevrim ömrü", text: "Günlük şarj–deşarj döngülerinde kapasitenin korunması için kimya ve kullanım derinliği birlikte değerlendirilir." },
      { title: "Akıllı yönetim", text: "BMS; hücre dengesini, sıcaklığı ve akım sınırlarını izleyerek sistemi korur." },
      { title: "Modüler büyüme", text: "İhtiyaç arttıkça kapasitenin genişletilebileceği yapı tercih edilir." },
    ],
    questions: ["Günlük enerji tüketiminiz (kWh) nedir?", "Kaç saat / gün otonomi istiyorsunuz?", "Şarj kaynağı şebeke mi, güneş mi?"],
    productCategory: "enerji-depolama",
    builderUseCase: "ess",
  },
  {
    slug: "mikromobilite",
    name: "Mikromobilite",
    icon: "mobility",
    lead: "Şehir içi mobilite için hafif, dengeli ve günlük yoğun kullanıma dayanıklı kompakt lityum paketler.",
    intro:
      "Hafif elektrikli araçlarda batarya; menzil, ağırlık, boyut ve motor kontrolcüsü uyumluluğu arasında doğru dengeyi kurmalıdır.",
    applications: ["E-scooter", "E-bisiklet ve kargo bisikleti", "Hafif taşıma araçları", "Paylaşımlı mobilite filoları"],
    priorities: [
      { title: "Hafif ve kompakt", text: "Enerji yoğunluğu ve paket geometrisi araç tasarımıyla birlikte ele alınır." },
      { title: "Dayanıklılık", text: "Titreşim, darbe ve günlük yoğun şarj döngüleri tasarımda dikkate alınır." },
      { title: "Uyumluluk", text: "Kontrolcü gerilim aralığı, konnektör ve şarj cihazı uyumu doğrulanır." },
    ],
    questions: ["Motor ve kontrolcü gerilimi nedir?", "Hedef menzil ve araç ağırlığı nedir?", "Paket için ayrılan hacim ne kadar?"],
    productCategory: "mikromobilite",
    builderUseCase: "micromobility",
  },
  {
    slug: "savunma-sanayi",
    name: "Savunma Sanayi",
    icon: "shield",
    lead: "Zorlu saha koşulları, yüksek güvenlik ve güvenilir enerji sürekliliği odaklı özel batarya sistemleri.",
    intro:
      "Saha ve platform uygulamalarında batarya sistemleri; geniş sıcaklık aralığı, titreşim ve güvenlik gereksinimleri altında öngörülebilir çalışmalıdır.",
    applications: ["Taşınabilir saha ekipmanı", "Platform güç sistemleri", "Haberleşme ve gözetleme ekipmanı", "Özel gereksinimli projeler"],
    priorities: [
      { title: "Güvenlik önce", text: "Koruma katmanları ve arıza senaryoları proje başında tanımlanır." },
      { title: "Saha dayanımı", text: "Çevresel koşullar gereksinim dokümanından tasarıma aktarılır." },
      { title: "Enerji sürekliliği", text: "Kritik yüklerde kesintisiz çalışma için yedeklilik değerlendirilir." },
    ],
    questions: ["Çalışma sıcaklık aralığı nedir?", "Hangi standart veya şartnameye uyum gerekiyor?", "Kritik yük ve çalışma süresi nedir?"],
    productCategory: "savunma",
    builderUseCase: "defense",
  },
  {
    slug: "endustriyel-uygulamalar",
    name: "Endüstriyel Uygulamalar",
    icon: "factory",
    lead: "Saha robotiğinden ağır iş ekipmanlarına kadar kesintisiz güç gerektiren sistemler için özel lityum çözümler.",
    intro:
      "Endüstriyel ekipmanlarda batarya; vardiya düzeni, tepe güç talepleri ve şarj altyapısıyla birlikte tasarlandığında verimli çalışır.",
    applications: ["Saha robotları", "AGV ve iç lojistik", "Ağır iş ekipmanları", "Kesintisiz güç gerektiren sistemler"],
    priorities: [
      { title: "Yüksek güç", text: "Tepe akımlar ve sürekli yük profili birlikte değerlendirilir." },
      { title: "Vardiyaya uygun şarj", text: "Fırsat şarjı ve şarj süresi operasyon planına göre belirlenir." },
      { title: "Entegrasyon", text: "Ekipmanla haberleşme ve izleme gereksinimleri tanımlanır." },
    ],
    questions: ["Ekipmanın sürekli ve tepe gücü nedir?", "Vardiya süresi ve şarj fırsatları nelerdir?", "Ortam koşulları (toz, nem, titreşim) nasıl?"],
    productCategory: "endustriyel",
    builderUseCase: "industrial",
  },
];

export function getSolution(slug: string) {
  return solutions.find((s) => s.slug === slug) ?? null;
}
