/**
 * Tarayıcıya gidebilecek, gizli olmayan site ayarları.
 * Ticari kararlar (pazar, para birimi, kargo, vergi) müşteriyle netleşene kadar
 * burada yapılandırılabilir biçimde tutulur — kod içinde sabit karar verilmez.
 */
export const siteConfig = {
  name: "Eisen Energy",
  tagline: "Advanced Lithium Energy",
  description:
    "Enerji depolama, mikromobilite, savunma ve endüstriyel uygulamalar için lityum batarya çözümleri, ürün kataloğu ve akıllı batarya proje oluşturucu.",
  // eisenenergy.com üzerinde yayımlanan doğrulanmış iletişim adresi
  email: "info@eisenenergy.com",
  // Sağlanmadı — eklenene kadar arayüzde gösterilmez
  phone: null as string | null,
  address: null as string | null,
  social: [] as { label: string; href: string }[],
};

export const commerceConfig = {
  currency: process.env.NEXT_PUBLIC_CURRENCY || "TRY",
  locale: process.env.NEXT_PUBLIC_LOCALE || "tr-TR",
  /** KDV dahil mi? Karar bekleniyor → null: arayüzde "netleştirilecek" yazılır */
  pricesIncludeTax: null as boolean | null,
  /** Kargo modeli karar bekleniyor: 'tbd' iken toplam tutara kargo eklenmez */
  shipping: { mode: "tbd" as "tbd" | "flat" | "free", flatAmount: 0 },
  maxQtyPerItem: 20,
};

export const isPreview = process.env.NEXT_PUBLIC_PREVIEW === "1";
