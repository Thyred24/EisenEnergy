/** Sıkça sorulan sorular — şirket politikaları netleştikçe güncellenmelidir. */
export interface FaqItem { q: string; a: string; group: "Proje" | "Sipariş" | "Teknik" | "Genel" }

export const faq: FaqItem[] = [
  { group: "Proje", q: "Akıllı proje oluşturucu nasıl çalışır?", a: "İhtiyacınızı kendi cümlelerinizle anlatırsınız; ardından kullanım alanı, yükler, gerilim, çalışma süresi ve çevre koşulları gibi bilgileri adım adım tamamlarsınız. Sistem bu bilgilerden bir ön değerlendirme hazırlar. Dilerseniz sonucu şirketimize teklif talebi olarak iletebilirsiniz." },
  { group: "Proje", q: "Oluşturulan öneri kesin bir mühendislik tasarımı mı?", a: "Hayır. Sonuç bir ön değerlendirmedir. Kapasite, gerilim ve bileşen seçimleri üretim öncesinde şirket mühendisleri tarafından yük profili, çevre koşulları ve güvenlik gereksinimlerine göre doğrulanır." },
  { group: "Proje", q: "Teklif talebi için üye olmam gerekiyor mu?", a: "Hayır. Üyelik gerekmez. Talep sırasında iletişim bilgilerinizi bırakırsınız; size bir proje numarası verilir ve süreç e-posta üzerinden yürütülür." },
  { group: "Sipariş", q: "Hesap açmadan sipariş verebilir miyim?", a: "Evet. Misafir ödeme ile siparişinizi tamamlayabilirsiniz. Sipariş numaranız ve e-posta adresinizle sipariş durumunuzu takip edebilirsiniz." },
  { group: "Sipariş", q: "Kargo ve teslimat süreleri nedir?", a: "Gönderim bölgeleri, kargo ücretleri ve teslimat süreleri yayına alınmadan önce netleştirilecek ve bu sayfada yayımlanacaktır." },
  { group: "Sipariş", q: "Fiyatı görünmeyen ürünler için ne yapmalıyım?", a: "Projeye göre yapılandırılan ürünlerde fiyat teklif ile verilir. Ürün sayfasındaki “Teklif iste” düğmesiyle talebinizi iletebilirsiniz." },
  { group: "Teknik", q: "Hangi batarya kimyasını seçmeliyim?", a: "Seçim uygulamanın önceliklerine bağlıdır: ağırlık, çevrim ömrü, sıcaklık aralığı ve güvenlik gereksinimleri birlikte değerlendirilir. Bilgi merkezindeki LFP ve NMC rehberi iyi bir başlangıçtır." },
  { group: "Teknik", q: "Soğuk ortamda lityum batarya kullanılabilir mi?", a: "Kullanılabilir; ancak düşük sıcaklıkta şarj ve kapasite davranışı tasarımda dikkate alınmalıdır. Isıtma ve sıcaklığa duyarlı şarj yönetimi gibi önlemler proje bazında değerlendirilir." },
  { group: "Genel", q: "Size nasıl ulaşabilirim?", a: "İletişim sayfasındaki formu kullanabilir veya info@eisenenergy.com adresine e-posta gönderebilirsiniz." },
];
