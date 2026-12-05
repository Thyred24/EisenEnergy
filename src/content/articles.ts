/**
 * Bilgi merkezi içerikleri.
 * Genel teknik bilgilendirme amaçlıdır; yayın öncesi şirket mühendislik ekibince
 * gözden geçirilmelidir. Yeni içerik eklemek için diziye yeni bir kayıt ekleyin.
 * Gövde blokları: p (paragraf), h (ara başlık), ul (liste), note (vurgulu not).
 */
export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "note"; text: string };

export interface Article {
  slug: string;
  title: string;
  excerpt: string;
  category: "Rehber" | "Teknik" | "Uygulama";
  readingMinutes: number;
  publishedAt: string;
  reviewStatus: "taslak" | "onaylı";
  body: ArticleBlock[];
}

export const articles: Article[] = [
  {
    slug: "batarya-kapasitesi-nasil-hesaplanir",
    title: "Batarya kapasitesi nasıl hesaplanır?",
    excerpt: "Günlük enerji ihtiyacından kullanılabilir kapasiteye: ön boyutlandırmada dikkate alınan temel adımlar.",
    category: "Rehber",
    readingMinutes: 6,
    publishedAt: "2026-11-20",
    reviewStatus: "taslak",
    body: [
      { type: "p", text: "Bir batarya sistemini boyutlandırmanın ilk adımı, beslenecek yüklerin ne kadar enerji tükettiğini anlamaktır. Enerji, güç ile sürenin çarpımıdır: 100 W gücündeki bir cihaz 5 saat çalıştığında 500 Wh enerji tüketir." },
      { type: "h", text: "1. Yük listesini çıkarın" },
      { type: "p", text: "Her cihazın gücünü (W), adedini ve günde kaç saat çalıştığını listeleyin. Toplam günlük enerji, bu çarpımların toplamıdır." },
      { type: "h", text: "2. Kullanılabilir kapasiteyi düşünün" },
      { type: "p", text: "Bataryanın etiket kapasitesinin tamamı her zaman kullanılmaz. Kullanım derinliği, dönüşüm verimi ve sıcaklık gibi etkenler kullanılabilir enerjiyi azaltır. Bu nedenle ön hesapta bir pay bırakılır." },
      { type: "ul", items: ["Kullanım derinliği (DoD): bataryanın ne kadarının düzenli kullanılacağı", "Verim: inverter ve dönüşüm kayıpları", "Sıcaklık: düşük sıcaklıkta kullanılabilir kapasite azalabilir", "Tasarım payı: gelecekteki yük artışı ve yaşlanma"] },
      { type: "h", text: "3. Gücü ayrıca kontrol edin" },
      { type: "p", text: "Kapasite yeterli olsa bile, aynı anda çalışan yüklerin toplam gücü ve motor gibi yüklerin kalkış akımları; BMS, kablo ve koruma elemanlarının seçimini belirler." },
      { type: "note", text: "Bu rehber genel bilgilendirme amaçlıdır. Kesin boyutlandırma; yük profili, çevre koşulları ve güvenlik gereksinimleri değerlendirilerek mühendislik ekibince yapılmalıdır." },
    ],
  },
  {
    slug: "lfp-ve-nmc-farki",
    title: "LFP ve NMC: hangi kimya hangi uygulamaya?",
    excerpt: "İki yaygın lityum kimyasının güçlü yönleri ve seçimde dikkate alınan ölçütler.",
    category: "Teknik",
    readingMinutes: 5,
    publishedAt: "2026-11-12",
    reviewStatus: "taslak",
    body: [
      { type: "p", text: "Lityum batarya dünyasında en sık karşılaşılan iki kimya LFP (lityum demir fosfat) ve NMC'dir (nikel-mangan-kobalt). Doğru seçim, uygulamanın önceliklerine bağlıdır." },
      { type: "h", text: "LFP öne çıktığı durumlar" },
      { type: "ul", items: ["Sabit enerji depolama gibi ağırlığın kritik olmadığı uygulamalar", "Uzun çevrim ömrünün öncelikli olduğu sistemler", "Termal kararlılığın önem taşıdığı kurulumlar"] },
      { type: "h", text: "NMC öne çıktığı durumlar" },
      { type: "ul", items: ["Ağırlık ve hacmin kritik olduğu mobil uygulamalar", "Yüksek enerji yoğunluğu gerektiren kompakt paketler"] },
      { type: "p", text: "Her iki kimyada da güvenli çalışma; uygun hücre seçimi, doğru BMS ayarları ve mekanik/termal tasarım ile sağlanır." },
      { type: "note", text: "Kimya seçimi tek başına bir karar değildir; sıcaklık aralığı, şarj profili ve güvenlik gereksinimleriyle birlikte değerlendirilmelidir." },
    ],
  },
  {
    slug: "soguk-ortamda-lityum-batarya",
    title: "Soğuk ortamda lityum batarya kullanımı",
    excerpt: "Düşük sıcaklığın şarj ve kapasite üzerindeki etkileri ve tasarımda alınan önlemler.",
    category: "Uygulama",
    readingMinutes: 4,
    publishedAt: "2026-10-30",
    reviewStatus: "taslak",
    body: [
      { type: "p", text: "Lityum bataryalar düşük sıcaklıklarda daha az kullanılabilir kapasite sunabilir ve şarj sırasında özel koşullara ihtiyaç duyabilir." },
      { type: "h", text: "Şarj sıcaklığı" },
      { type: "p", text: "Birçok lityum hücrede donma noktası altında şarj sınırlandırılır. Bu nedenle soğuk ortamlarda ısıtma çözümleri veya şarjı sıcaklığa göre yöneten bir BMS tercih edilir." },
      { type: "h", text: "Tasarımda alınan önlemler" },
      { type: "ul", items: ["Isıtıcı ped veya yalıtımlı muhafaza", "Sıcaklık sensörleri ve BMS ile şarj kontrolü", "Kapasite hesabında sıcaklık payı"] },
      { type: "note", text: "Sıcaklık sınırları hücre üreticisinin veri sayfasına göre belirlenir; proje bazında doğrulanmalıdır." },
    ],
  },
];

export function getArticle(slug: string) {
  return articles.find((a) => a.slug === slug) ?? null;
}
