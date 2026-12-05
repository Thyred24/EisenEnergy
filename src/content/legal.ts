/**
 * Yasal sayfa ŞABLONLARI.
 * Buradaki metinler hukuki metin DEĞİLDİR; yalnızca sayfa yapısını ve
 * doldurulması gereken başlıkları gösterir. Yayından önce şirketin hukuk
 * danışmanınca hazırlanmış/onaylanmış metinlerle değiştirilmelidir.
 */
export interface LegalPage {
  slug: string;
  title: string;
  summary: string;
  sections: { heading: string; guidance: string }[];
  approved: boolean;
}

export const legalPages: LegalPage[] = [
  {
    slug: "kvkk-aydinlatma-metni",
    title: "KVKK Aydınlatma Metni",
    summary: "Kişisel verilerin işlenmesine ilişkin aydınlatma metni.",
    approved: false,
    sections: [
      { heading: "Veri sorumlusu", guidance: "Şirket unvanı, adresi ve iletişim bilgileri." },
      { heading: "İşlenen kişisel veriler", guidance: "İletişim, sipariş, teslimat, fatura ve proje talebi verileri." },
      { heading: "İşleme amaçları ve hukuki sebepler", guidance: "Sipariş ifası, teklif hazırlama, yasal yükümlülükler vb." },
      { heading: "Aktarım", guidance: "Kargo, ödeme ve e-posta hizmet sağlayıcıları gibi aktarım yapılan taraflar." },
      { heading: "Saklama süreleri", guidance: "Veri kategorilerine göre saklama süreleri." },
      { heading: "İlgili kişinin hakları", guidance: "Başvuru yöntemi ve iletişim kanalı." },
    ],
  },
  {
    slug: "cerez-politikasi",
    title: "Çerez Politikası",
    summary: "Sitede kullanılan çerezler ve tercihlerin yönetimi.",
    approved: false,
    sections: [
      { heading: "Kullanılan çerez türleri", guidance: "Zorunlu (sepet, yönetici oturumu), analitik ve pazarlama çerezleri (kullanılıyorsa)." },
      { heading: "Çerez tercihlerinin yönetimi", guidance: "Ziyaretçinin tercihlerini nasıl değiştirebileceği." },
    ],
  },
  {
    slug: "mesafeli-satis-sozlesmesi",
    title: "Mesafeli Satış Sözleşmesi ve Ön Bilgilendirme",
    summary: "Çevrim içi satışlarda taraflar arasındaki sözleşme ve ön bilgilendirme formu.",
    approved: false,
    sections: [
      { heading: "Taraflar", guidance: "Satıcı ve alıcı bilgileri." },
      { heading: "Sözleşme konusu ürün ve bedel", guidance: "Ürün, adet, fiyat, vergiler ve teslimat bedeli." },
      { heading: "Teslimat", guidance: "Teslimat yöntemi ve süresi." },
      { heading: "Cayma hakkı", guidance: "Cayma hakkının kullanımı ve istisnaları." },
      { heading: "Uyuşmazlık çözümü", guidance: "Yetkili merci." },
    ],
  },
  {
    slug: "iade-ve-teslimat",
    title: "İade ve Teslimat Koşulları",
    summary: "Gönderim, teslimat süreleri, iade ve değişim koşulları.",
    approved: false,
    sections: [
      { heading: "Gönderim bölgeleri ve ücretler", guidance: "Kargo firması, bölgeler ve ücret hesabı." },
      { heading: "Teslimat süreleri", guidance: "Stoklu ve siparişe özel ürünler için süreler." },
      { heading: "Lityum batarya sevkiyatı", guidance: "Tehlikeli madde taşıma kuralları ve özel sevkiyat koşulları." },
      { heading: "İade ve değişim", guidance: "Koşullar, süre ve iade süreci." },
    ],
  },
  {
    slug: "kullanim-kosullari",
    title: "Kullanım Koşulları",
    summary: "Web sitesinin kullanımına ilişkin koşullar.",
    approved: false,
    sections: [
      { heading: "Kapsam", guidance: "Sitenin kullanımı ve kabul." },
      { heading: "Proje oluşturucu sonuçları", guidance: "Ön değerlendirme niteliği ve sorumluluk sınırları." },
      { heading: "Fikri mülkiyet", guidance: "İçerik ve marka hakları." },
    ],
  },
];

export function getLegalPage(slug: string) {
  return legalPages.find((p) => p.slug === slug) ?? null;
}
