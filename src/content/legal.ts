/**
 * Yasal sayfa ŞABLONLARI (tr / en / de).
 * Buradaki metinler hukuki metin DEĞİLDİR; yalnızca sayfa yapısını ve doldurulması
 * gereken başlıkları gösterir. Yayından önce şirketin hukuk danışmanınca hazırlanmış/
 * onaylanmış metinlerle (her dil için ayrı onaylı çeviriyle) değiştirilmelidir.
 */
import { l, type L } from "@/i18n/define";
import type { Locale } from "@/i18n/config";

export interface LegalPage { slug: string; title: string; summary: string; sections: { heading: string; guidance: string }[]; approved: boolean }
interface LegalSource { slug: string; title: L; summary: L; sections: { heading: L; guidance: L }[]; approved: boolean }
const s = (heading: L, guidance: L) => ({ heading, guidance });

const source: LegalSource[] = [
  {
    slug: "kvkk-aydinlatma-metni",
    title: l("KVKK Aydınlatma Metni", "Privacy Notice (Turkish KVKK)", "Datenschutzhinweis (türkisches KVKK)"),
    summary: l("Kişisel verilerin işlenmesine ilişkin aydınlatma metni.", "Information notice on the processing of personal data.", "Informationen zur Verarbeitung personenbezogener Daten."),
    approved: false,
    sections: [
      s(l("Veri sorumlusu", "Data controller", "Verantwortlicher"), l("Şirket unvanı, adresi ve iletişim bilgileri.", "Company name, address and contact details.", "Firmenname, Anschrift und Kontaktdaten.")),
      s(l("İşlenen kişisel veriler", "Personal data processed", "Verarbeitete personenbezogene Daten"), l("İletişim, sipariş, teslimat, fatura, proje talebi ve e-posta doğrulama verileri.", "Contact, order, delivery, billing, project request and email verification data.", "Kontakt-, Bestell-, Liefer-, Rechnungs-, Projektanfrage- und E-Mail-Verifizierungsdaten.")),
      s(l("İşleme amaçları ve hukuki sebepler", "Purposes and legal bases", "Zwecke und Rechtsgrundlagen"), l("Sipariş ifası, teklif hazırlama, e-posta adresinin doğrulanması, yasal yükümlülükler vb.", "Order fulfilment, quotation, verifying the email address, legal obligations, etc.", "Bestellabwicklung, Angebotserstellung, Verifizierung der E-Mail-Adresse, gesetzliche Pflichten usw.")),
      s(l("Aktarım", "Transfers", "Übermittlung"), l("Kargo, ödeme ve e-posta hizmet sağlayıcıları gibi aktarım yapılan taraflar.", "Recipients such as shipping, payment and email service providers.", "Empfänger wie Versand-, Zahlungs- und E-Mail-Dienstleister.")),
      s(l("Saklama süreleri", "Retention periods", "Speicherfristen"), l("Veri kategorilerine göre saklama süreleri.", "Retention periods by data category.", "Speicherfristen je Datenkategorie.")),
      s(l("İlgili kişinin hakları", "Data subject rights", "Betroffenenrechte"), l("Başvuru yöntemi ve iletişim kanalı.", "How to submit a request and the contact channel.", "Antragsweg und Kontaktkanal.")),
    ],
  },
  {
    slug: "cerez-politikasi",
    title: l("Çerez Politikası", "Cookie Policy", "Cookie-Richtlinie"),
    summary: l("Sitede kullanılan çerezler ve tercihlerin yönetimi.", "Cookies used on the site and how to manage preferences.", "Auf der Website verwendete Cookies und Verwaltung der Einstellungen."),
    approved: false,
    sections: [
      s(l("Kullanılan çerez türleri", "Types of cookies used", "Verwendete Cookie-Arten"), l("Zorunlu (sepet, yönetici oturumu), analitik ve pazarlama çerezleri (kullanılıyorsa).", "Essential (cart, admin session), analytics and marketing cookies (if used).", "Notwendige (Warenkorb, Admin-Sitzung), Analyse- und Marketing-Cookies (falls verwendet).")),
      s(l("Çerez tercihlerinin yönetimi", "Managing cookie preferences", "Cookie-Einstellungen verwalten"), l("Ziyaretçinin tercihlerini nasıl değiştirebileceği.", "How visitors can change their preferences.", "Wie Besucher ihre Einstellungen ändern können.")),
    ],
  },
  {
    slug: "mesafeli-satis-sozlesmesi",
    title: l("Mesafeli Satış Sözleşmesi ve Ön Bilgilendirme", "Distance Sales Contract and Pre-Contract Information", "Fernabsatzvertrag und vorvertragliche Informationen"),
    summary: l("Çevrim içi satışlarda taraflar arasındaki sözleşme ve ön bilgilendirme formu.", "The contract and pre-contract information form for online sales.", "Vertrag und vorvertragliches Informationsformular für Online-Verkäufe."),
    approved: false,
    sections: [
      s(l("Taraflar", "Parties", "Vertragsparteien"), l("Satıcı ve alıcı bilgileri.", "Seller and buyer details.", "Angaben zu Verkäufer und Käufer.")),
      s(l("Sözleşme konusu ürün ve bedel", "Products and price", "Vertragsgegenstand und Preis"), l("Ürün, adet, fiyat, vergiler ve teslimat bedeli.", "Product, quantity, price, taxes and delivery cost.", "Produkt, Menge, Preis, Steuern und Lieferkosten.")),
      s(l("Teslimat", "Delivery", "Lieferung"), l("Teslimat yöntemi ve süresi.", "Delivery method and time.", "Lieferart und -zeit.")),
      s(l("Cayma hakkı", "Right of withdrawal", "Widerrufsrecht"), l("Cayma hakkının kullanımı ve istisnaları.", "Exercising the right of withdrawal and exceptions.", "Ausübung des Widerrufsrechts und Ausnahmen.")),
      s(l("Uyuşmazlık çözümü", "Dispute resolution", "Streitbeilegung"), l("Yetkili merci.", "Competent authority.", "Zuständige Stelle.")),
    ],
  },
  {
    slug: "iade-ve-teslimat",
    title: l("İade ve Teslimat Koşulları", "Returns and Delivery Terms", "Rückgabe- und Lieferbedingungen"),
    summary: l("Gönderim, teslimat süreleri, iade ve değişim koşulları.", "Shipping, delivery times, returns and exchanges.", "Versand, Lieferzeiten, Rückgabe und Umtausch."),
    approved: false,
    sections: [
      s(l("Gönderim bölgeleri ve ücretler", "Shipping regions and costs", "Versandregionen und Kosten"), l("Kargo firması, bölgeler ve ücret hesabı.", "Carrier, regions and cost calculation.", "Versanddienstleister, Regionen und Kostenberechnung.")),
      s(l("Teslimat süreleri", "Delivery times", "Lieferzeiten"), l("Stoklu ve siparişe özel ürünler için süreler.", "Times for stocked and made-to-order products.", "Zeiten für Lagerware und Auftragsfertigung.")),
      s(l("Lityum batarya sevkiyatı", "Shipping lithium batteries", "Versand von Lithiumbatterien"), l("Tehlikeli madde taşıma kuralları ve özel sevkiyat koşulları.", "Dangerous goods rules and special shipping conditions.", "Gefahrgutvorschriften und besondere Versandbedingungen.")),
      s(l("İade ve değişim", "Returns and exchanges", "Rückgabe und Umtausch"), l("Koşullar, süre ve iade süreci.", "Conditions, deadlines and the returns process.", "Bedingungen, Fristen und Rückgabeprozess.")),
    ],
  },
  {
    slug: "kullanim-kosullari",
    title: l("Kullanım Koşulları", "Terms of Use", "Nutzungsbedingungen"),
    summary: l("Web sitesinin kullanımına ilişkin koşullar.", "Terms governing the use of the website.", "Bedingungen für die Nutzung der Website."),
    approved: false,
    sections: [
      s(l("Kapsam", "Scope", "Geltungsbereich"), l("Sitenin kullanımı ve kabul.", "Use of the site and acceptance.", "Nutzung der Website und Annahme.")),
      s(l("Proje oluşturucu sonuçları", "Project builder results", "Ergebnisse des Projektkonfigurators"), l("Ön değerlendirme niteliği ve sorumluluk sınırları.", "Preliminary nature of results and limits of liability.", "Vorläufiger Charakter der Ergebnisse und Haftungsgrenzen.")),
      s(l("Fikri mülkiyet", "Intellectual property", "Geistiges Eigentum"), l("İçerik ve marka hakları.", "Content and trademark rights.", "Inhalts- und Markenrechte.")),
    ],
  },
];

const pick = (p: LegalSource, loc: Locale): LegalPage => ({
  slug: p.slug, approved: p.approved, title: p.title[loc], summary: p.summary[loc],
  sections: p.sections.map((x) => ({ heading: x.heading[loc], guidance: x.guidance[loc] })),
});
export const legalSlugs = source.map((p) => p.slug);
export function getLegalPages(locale: Locale): LegalPage[] { return source.map((p) => pick(p, locale)); }
export function getLegalPage(slug: string, locale: Locale): LegalPage | null {
  const p = source.find((x) => x.slug === slug);
  return p ? pick(p, locale) : null;
}
