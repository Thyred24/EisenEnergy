/**
 * Bilgi merkezi içerikleri (tr / en / de).
 * Genel teknik bilgilendirme amaçlıdır; yayın öncesi şirket mühendislik ekibince
 * gözden geçirilmelidir. Gövde blokları: p (paragraf), h (ara başlık), ul (liste), note (vurgulu not).
 */
import { l, type L } from "@/i18n/define";
import type { Locale } from "@/i18n/config";

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "note"; text: string };

type BlockSource =
  | { type: "p" | "h" | "note"; text: L }
  | { type: "ul"; items: L[] };

export type ArticleCategory = "guide" | "technical" | "application";

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  category: ArticleCategory;
  readingMinutes: number;
  publishedAt: string;
  reviewStatus: "draft" | "approved";
  body: ArticleBlock[];
}

interface ArticleSource extends Omit<Article, "title" | "excerpt" | "body"> { title: L; excerpt: L; body: BlockSource[] }

const source: ArticleSource[] = [
  {
    slug: "batarya-kapasitesi-nasil-hesaplanir",
    title: l("Batarya kapasitesi nasıl hesaplanır?", "How is battery capacity calculated?", "Wie berechnet man die Batteriekapazität?"),
    excerpt: l("Günlük enerji ihtiyacından kullanılabilir kapasiteye: ön boyutlandırmada dikkate alınan temel adımlar.", "From daily energy demand to usable capacity: the basic steps of preliminary sizing.", "Vom täglichen Energiebedarf zur nutzbaren Kapazität: die Grundschritte der Vorauslegung."),
    category: "guide",
    readingMinutes: 6,
    publishedAt: "2026-11-20",
    reviewStatus: "draft",
    body: [
      { type: "p", text: l("Bir batarya sistemini boyutlandırmanın ilk adımı, beslenecek yüklerin ne kadar enerji tükettiğini anlamaktır. Enerji, güç ile sürenin çarpımıdır: 100 W gücündeki bir cihaz 5 saat çalıştığında 500 Wh enerji tüketir.", "The first step in sizing a battery system is understanding how much energy the loads consume. Energy is power multiplied by time: a 100 W device running for 5 hours consumes 500 Wh.", "Der erste Schritt bei der Auslegung eines Batteriesystems ist zu verstehen, wie viel Energie die Verbraucher benötigen. Energie ist Leistung mal Zeit: Ein 100-W-Gerät, das 5 Stunden läuft, verbraucht 500 Wh.") },
      { type: "h", text: l("1. Yük listesini çıkarın", "1. List your loads", "1. Verbraucher auflisten") },
      { type: "p", text: l("Her cihazın gücünü (W), adedini ve günde kaç saat çalıştığını listeleyin. Toplam günlük enerji, bu çarpımların toplamıdır.", "List each device's power (W), quantity and daily operating hours. Total daily energy is the sum of these products.", "Notieren Sie für jedes Gerät Leistung (W), Anzahl und tägliche Betriebsstunden. Der tägliche Gesamtenergiebedarf ist die Summe dieser Produkte.") },
      { type: "h", text: l("2. Kullanılabilir kapasiteyi düşünün", "2. Consider usable capacity", "2. Nutzbare Kapazität berücksichtigen") },
      { type: "p", text: l("Bataryanın etiket kapasitesinin tamamı her zaman kullanılmaz. Kullanım derinliği, dönüşüm verimi ve sıcaklık gibi etkenler kullanılabilir enerjiyi azaltır. Bu nedenle ön hesapta bir pay bırakılır.", "Not all of a battery's nameplate capacity is always used. Depth of discharge, conversion efficiency and temperature reduce usable energy, so the preliminary calculation leaves a margin.", "Nicht die gesamte Nennkapazität einer Batterie wird immer genutzt. Entladetiefe, Wandlungswirkungsgrad und Temperatur verringern die nutzbare Energie; daher sieht die Vorberechnung eine Reserve vor.") },
      { type: "ul", items: [
        l("Kullanım derinliği (DoD): bataryanın ne kadarının düzenli kullanılacağı", "Depth of discharge (DoD): how much of the battery is used regularly", "Entladetiefe (DoD): welcher Anteil der Batterie regelmäßig genutzt wird"),
        l("Verim: inverter ve dönüşüm kayıpları", "Efficiency: inverter and conversion losses", "Wirkungsgrad: Wechselrichter- und Wandlungsverluste"),
        l("Sıcaklık: düşük sıcaklıkta kullanılabilir kapasite azalabilir", "Temperature: usable capacity may drop at low temperatures", "Temperatur: Bei Kälte kann die nutzbare Kapazität sinken"),
        l("Tasarım payı: gelecekteki yük artışı ve yaşlanma", "Design margin: future load growth and ageing", "Auslegungsreserve: künftiger Mehrbedarf und Alterung"),
      ] },
      { type: "h", text: l("3. Gücü ayrıca kontrol edin", "3. Check power separately", "3. Leistung separat prüfen") },
      { type: "p", text: l("Kapasite yeterli olsa bile, aynı anda çalışan yüklerin toplam gücü ve motor gibi yüklerin kalkış akımları; BMS, kablo ve koruma elemanlarının seçimini belirler.", "Even when capacity is sufficient, the combined power of simultaneous loads and the inrush currents of loads such as motors determine the choice of BMS, cabling and protection devices.", "Auch bei ausreichender Kapazität bestimmen die Summenleistung gleichzeitiger Verbraucher und die Anlaufströme etwa von Motoren die Auswahl von BMS, Verkabelung und Schutzorganen.") },
      { type: "note", text: l("Bu rehber genel bilgilendirme amaçlıdır. Kesin boyutlandırma; yük profili, çevre koşulları ve güvenlik gereksinimleri değerlendirilerek mühendislik ekibince yapılmalıdır.", "This guide is for general information. Final sizing must be done by the engineering team, taking into account the load profile, environmental conditions and safety requirements.", "Dieser Leitfaden dient der allgemeinen Information. Die endgültige Auslegung muss das Engineering-Team unter Berücksichtigung von Lastprofil, Umgebungsbedingungen und Sicherheitsanforderungen vornehmen.") },
    ],
  },
  {
    slug: "lfp-ve-nmc-farki",
    title: l("LFP ve NMC: hangi kimya hangi uygulamaya?", "LFP vs NMC: which chemistry for which application?", "LFP oder NMC: Welche Chemie für welche Anwendung?"),
    excerpt: l("İki yaygın lityum kimyasının güçlü yönleri ve seçimde dikkate alınan ölçütler.", "The strengths of two common lithium chemistries and the criteria for choosing between them.", "Die Stärken zweier gängiger Lithiumchemien und die Kriterien für die Auswahl."),
    category: "technical",
    readingMinutes: 5,
    publishedAt: "2026-11-12",
    reviewStatus: "draft",
    body: [
      { type: "p", text: l("Lityum batarya dünyasında en sık karşılaşılan iki kimya LFP (lityum demir fosfat) ve NMC'dir (nikel-mangan-kobalt). Doğru seçim, uygulamanın önceliklerine bağlıdır.", "The two most common chemistries in lithium batteries are LFP (lithium iron phosphate) and NMC (nickel manganese cobalt). The right choice depends on the application's priorities.", "Die beiden häufigsten Chemien bei Lithiumbatterien sind LFP (Lithium-Eisenphosphat) und NMC (Nickel-Mangan-Kobalt). Die richtige Wahl hängt von den Prioritäten der Anwendung ab.") },
      { type: "h", text: l("LFP öne çıktığı durumlar", "Where LFP stands out", "Wo LFP punktet") },
      { type: "ul", items: [
        l("Sabit enerji depolama gibi ağırlığın kritik olmadığı uygulamalar", "Applications where weight is not critical, such as stationary storage", "Anwendungen, bei denen das Gewicht unkritisch ist, etwa stationäre Speicher"),
        l("Uzun çevrim ömrünün öncelikli olduğu sistemler", "Systems where long cycle life is a priority", "Systeme, bei denen hohe Zyklenlebensdauer Vorrang hat"),
        l("Termal kararlılığın önem taşıdığı kurulumlar", "Installations where thermal stability matters", "Installationen, bei denen thermische Stabilität wichtig ist"),
      ] },
      { type: "h", text: l("NMC öne çıktığı durumlar", "Where NMC stands out", "Wo NMC punktet") },
      { type: "ul", items: [
        l("Ağırlık ve hacmin kritik olduğu mobil uygulamalar", "Mobile applications where weight and volume are critical", "Mobile Anwendungen, bei denen Gewicht und Volumen entscheidend sind"),
        l("Yüksek enerji yoğunluğu gerektiren kompakt paketler", "Compact packs that require high energy density", "Kompakte Packs mit hohem Energiedichtebedarf"),
      ] },
      { type: "p", text: l("Her iki kimyada da güvenli çalışma; uygun hücre seçimi, doğru BMS ayarları ve mekanik/termal tasarım ile sağlanır.", "With both chemistries, safe operation is ensured through proper cell selection, correct BMS settings and mechanical/thermal design.", "Bei beiden Chemien wird der sichere Betrieb durch geeignete Zellauswahl, korrekte BMS-Einstellungen und mechanisch-thermisches Design gewährleistet.") },
      { type: "note", text: l("Kimya seçimi tek başına bir karar değildir; sıcaklık aralığı, şarj profili ve güvenlik gereksinimleriyle birlikte değerlendirilmelidir.", "Chemistry is not a standalone decision; it must be evaluated together with temperature range, charging profile and safety requirements.", "Die Chemiewahl ist keine Einzelentscheidung; sie ist zusammen mit Temperaturbereich, Ladeprofil und Sicherheitsanforderungen zu bewerten.") },
    ],
  },
  {
    slug: "soguk-ortamda-lityum-batarya",
    title: l("Soğuk ortamda lityum batarya kullanımı", "Using lithium batteries in cold environments", "Lithiumbatterien in kalter Umgebung"),
    excerpt: l("Düşük sıcaklığın şarj ve kapasite üzerindeki etkileri ve tasarımda alınan önlemler.", "How low temperatures affect charging and capacity, and the design measures taken.", "Wie Kälte Laden und Kapazität beeinflusst – und welche Maßnahmen im Design helfen."),
    category: "application",
    readingMinutes: 4,
    publishedAt: "2026-10-30",
    reviewStatus: "draft",
    body: [
      { type: "p", text: l("Lityum bataryalar düşük sıcaklıklarda daha az kullanılabilir kapasite sunabilir ve şarj sırasında özel koşullara ihtiyaç duyabilir.", "Lithium batteries may offer less usable capacity at low temperatures and may need special conditions when charging.", "Lithiumbatterien können bei niedrigen Temperaturen weniger nutzbare Kapazität bieten und beim Laden besondere Bedingungen erfordern.") },
      { type: "h", text: l("Şarj sıcaklığı", "Charging temperature", "Ladetemperatur") },
      { type: "p", text: l("Birçok lityum hücrede donma noktası altında şarj sınırlandırılır. Bu nedenle soğuk ortamlarda ısıtma çözümleri veya şarjı sıcaklığa göre yöneten bir BMS tercih edilir.", "Many lithium cells restrict charging below freezing. In cold environments, heating solutions or a BMS that manages charging by temperature are therefore preferred.", "Viele Lithiumzellen begrenzen das Laden unter dem Gefrierpunkt. In kalter Umgebung werden daher Heizlösungen oder ein temperaturgeführtes BMS bevorzugt.") },
      { type: "h", text: l("Tasarımda alınan önlemler", "Design measures", "Maßnahmen im Design") },
      { type: "ul", items: [
        l("Isıtıcı ped veya yalıtımlı muhafaza", "Heating pad or insulated enclosure", "Heizmatte oder isoliertes Gehäuse"),
        l("Sıcaklık sensörleri ve BMS ile şarj kontrolü", "Temperature sensors and BMS-controlled charging", "Temperatursensoren und BMS-gesteuertes Laden"),
        l("Kapasite hesabında sıcaklık payı", "A temperature margin in the capacity calculation", "Temperaturreserve in der Kapazitätsberechnung"),
      ] },
      { type: "note", text: l("Sıcaklık sınırları hücre üreticisinin veri sayfasına göre belirlenir; proje bazında doğrulanmalıdır.", "Temperature limits are set by the cell manufacturer's datasheet and must be verified per project.", "Temperaturgrenzen richten sich nach dem Datenblatt des Zellherstellers und sind projektbezogen zu prüfen.") },
    ],
  },
];

const pick = (a: ArticleSource, loc: Locale): Article => ({
  ...a,
  title: a.title[loc],
  excerpt: a.excerpt[loc],
  body: a.body.map((b): ArticleBlock => (b.type === "ul" ? { type: "ul", items: b.items.map((i) => i[loc]) } : { type: b.type, text: b.text[loc] })),
});

export const articleSlugs = source.map((a) => a.slug);
export function getArticles(locale: Locale): Article[] { return source.map((a) => pick(a, locale)); }
export function getArticle(slug: string, locale: Locale): Article | null {
  const a = source.find((x) => x.slug === slug);
  return a ? pick(a, locale) : null;
}
