import type { ProjectInput, CustomerReport, CompanyReport } from "../sizing/types";
import type { StockStatus, Pricing } from "@/content/products";
import type { Locale } from "@/i18n/config";

export const projectStatuses = [
  { value: "new", label: "Yeni" },
  { value: "reviewing", label: "İncelemede" },
  { value: "awaiting_info", label: "Ek bilgi bekleniyor" },
  { value: "preparing_quote", label: "Teklif hazırlanıyor" },
  { value: "quote_sent", label: "Teklif gönderildi" },
  { value: "accepted", label: "Kabul edildi" },
  { value: "closed", label: "Kapatıldı" },
] as const;
export type ProjectStatus = (typeof projectStatuses)[number]["value"];

/**
 * Müşterinin takip ekranında gördüğü aşamalar. Yönetim panelindeki her iç durum
 * tam olarak bir müşteri aşamasına eşlenir; böylece panel ve takip ekranı tutarlı kalır.
 */
export const publicProjectSteps = ["Talep alındı", "Mühendislik incelemesi", "Teklif hazırlığı", "Teklif iletildi", "Sonuçlandı"] as const;
export const publicProjectStage: Record<ProjectStatus, { step: number; label: string; text: string }> = {
  new: { step: 0, label: "Talep alındı", text: "Talebiniz bize ulaştı ve inceleme sırasına alındı." },
  reviewing: { step: 1, label: "Mühendislik incelemesinde", text: "Mühendislik ekibimiz ön değerlendirmenizi inceliyor." },
  awaiting_info: { step: 1, label: "Sizden ek bilgi bekleniyor", text: "Değerlendirmeye devam etmek için ek bilgiye ihtiyacımız var; ekibimiz sizinle e-posta üzerinden iletişime geçecek." },
  preparing_quote: { step: 2, label: "Teklif hazırlanıyor", text: "Sisteminiz için teklif hazırlanıyor." },
  quote_sent: { step: 3, label: "Teklif iletildi", text: "Teklifiniz e-posta adresinize gönderildi." },
  accepted: { step: 4, label: "Onaylandı", text: "Proje onaylandı; sonraki adımlar sizinle paylaşılacak." },
  closed: { step: 4, label: "Kapatıldı", text: "Bu proje talebi kapatıldı. Sorularınız için bizimle iletişime geçebilirsiniz." },
};

export const orderStatuses = [
  { value: "received", label: "Sipariş alındı" },
  { value: "preparing", label: "Hazırlanıyor" },
  { value: "shipped", label: "Kargoya verildi" },
  { value: "delivered", label: "Teslim edildi" },
  { value: "cancelled", label: "İptal edildi" },
] as const;
export type OrderStatus = (typeof orderStatuses)[number]["value"];

export const paymentStatuses = [
  { value: "test_approved", label: "Test ödemesi (gerçek değil)" },
  { value: "pending", label: "Ödeme bekleniyor" },
  { value: "paid", label: "Ödendi" },
  { value: "failed", label: "Başarısız" },
  { value: "refunded", label: "İade edildi" },
] as const;
export type PaymentStatus = (typeof paymentStatuses)[number]["value"];

/**
 * Geçmiş kaydı. `action` Türkçe açıklamadır (yönetim paneli); `code` dil bağımsız
 * olay anahtarıdır — müşteriye açık ekranlar (sipariş takibi) metni bu anahtardan
 * kendi dilinde üretir. `public` yalnızca müşteriye gösterilebilecek olayları işaretler.
 */
export interface HistoryEntry { at: string; by: string; action: string; code?: string; value?: string; public?: boolean }
export interface InternalNote { id: string; at: string; author: string; text: string }

export interface ContactInfo {
  name: string;
  company?: string;
  email: string;
  phone?: string;
  city?: string;
  message?: string;
}

export interface ProjectRecord {
  id: string;
  number: string;
  createdAt: string;
  updatedAt: string;
  status: ProjectStatus;
  assignee?: string;
  contact: ContactInfo;
  input: ProjectInput;
  customerReport: CustomerReport;
  companyReport: CompanyReport;
  interpretMode: "ai" | "rules" | "manual";
  /** Takip numarasının SHA-256 özeti. Numaranın kendisi saklanmaz; yalnızca müşteriye bir kez verilir. */
  trackingHash?: string;
  /** Müşteriye yansıyan durum geçmişi (yalnızca durum ve zaman) */
  statusLog?: { at: string; status: ProjectStatus }[];
  /** Müşterinin arayüz dili: müşteri e-postaları bu dilde gönderilir */
  locale?: Locale;
  /** İstemcinin oluşturduğu tek kullanımlık gönderim kimliği — mükerrer talep önler */
  submissionId?: string;
  /**
   * E-posta adresi doğrulaması (müşteri hesabı DEĞİLDİR; yalnızca bu talepteki adresin
   * sahibine ulaşılabildiğini gösterir). "verified" yalnızca doğru kod girildiğinde yazılır.
   */
  emailVerification?: EmailVerificationState;
  notes: InternalNote[];
  history: HistoryEntry[];
}

export type EmailVerificationStatus = "pending" | "verified" | "send_failed" | "not_configured";
export interface EmailVerificationState {
  status: EmailVerificationStatus;
  /** Kodun gönderildiği kanal: gerçek gönderim mi, test (outbox) mı */
  delivery?: "sent" | "test";
  verifiedAt?: string;
  lastSentAt?: string;
}

/**
 * Doğrulama kodu kaydı. Kodun KENDİSİ saklanmaz: yalnızca sunucu sırrıyla HMAC-SHA256
 * özeti tutulur. Kayıt projeye bağlıdır; müşteri hesabı veya oturumu oluşturmaz.
 */
export interface EmailVerificationRecord {
  id: string;
  /** Neyi doğruluyor: proje talebi (varsayılan) veya sipariş öncesi e-posta */
  purpose?: "project" | "order";
  /** Proje doğrulamasında ilgili proje; sipariş doğrulamasında boş */
  projectId: string;
  /** Sipariş doğrulaması bir siparişte kullanıldıysa (tek kullanım) */
  usedAt?: string;
  orderId?: string;
  /** E-posta adresinin HMAC özeti (gönderim sıklığı sınırı için; adresin kendisi değil) */
  emailHash: string;
  codeHash: string;
  createdAt: string;
  expiresAt: string;
  /** Mevcut kod için yanlış deneme sayısı */
  attempts: number;
  /** Bu doğrulama için gönderilen toplam kod sayısı */
  sends: number;
  /** Gönderim zamanları (sıklık sınırı için) */
  sentAt: string[];
  consumedAt?: string;
  lastStatus: "sent" | "test" | "failed" | "not_configured";
}

export interface Address {
  line: string;
  district?: string;
  city: string;
  postalCode?: string;
  country: string;
}

export interface OrderItem {
  productId: string;
  slug: string;
  name: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  number: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMode: "test" | "live";
  paymentProvider: string;
  currency: string;
  items: OrderItem[];
  subtotal: number;
  /** Sunucuda doğrulanan promosyon indirimi (varsa) */
  discount?: number;
  promoCode?: string;
  shippingNote: string;
  total: number;
  customer: { name: string; email: string; phone: string; company?: string; taxId?: string };
  shippingAddress: Address;
  billingAddress: Address;
  customerNote?: string;
  /** Müşterinin arayüz dili: müşteri e-postaları bu dilde gönderilir */
  locale?: Locale;
  /** Ödeme öncesi e-posta doğrulaması (hesap değildir) */
  emailVerification?: EmailVerificationState;
  notes: InternalNote[];
  history: HistoryEntry[];
}

export interface ContactMessage {
  id: string;
  createdAt: string;
  topic: string;
  productSlug?: string;
  contact: ContactInfo;
  handled: boolean;
}

export interface ProductOverride {
  productId: string;
  pricing?: Pricing;
  stock?: StockStatus;
  published?: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface EmailLogEntry {
  id: string;
  at: string;
  kind: string;
  to: string;
  subject: string;
  status: "sent" | "not_configured" | "failed" | "test";
  error?: string;
}

export interface AuditEntry { id: string; at: string; actor: string; action: string; target?: string }

export interface Collections {
  projects: ProjectRecord;
  orders: OrderRecord;
  messages: ContactMessage;
  productOverrides: ProductOverride;
  emailLog: EmailLogEntry;
  audit: AuditEntry;
  verifications: EmailVerificationRecord;
}
export type CollectionName = keyof Collections;

/**
 * Depolama arayüzü. Yerelde JSON dosyaları, önizlemede bellek kullanılır.
 * Yayında PostgreSQL vb. bir veritabanı bu arayüzü uygulayarak bağlanır.
 */
export interface Store {
  readonly kind: string;
  all<K extends CollectionName>(name: K): Promise<Collections[K][]>;
  insert<K extends CollectionName>(name: K, item: Collections[K]): Promise<void>;
  /** Eşleşen kaydı günceller; bulunamazsa null döner */
  update<K extends CollectionName>(
    name: K,
    match: (item: Collections[K]) => boolean,
    mutate: (item: Collections[K]) => Collections[K],
  ): Promise<Collections[K] | null>;
  upsert<K extends CollectionName>(name: K, match: (item: Collections[K]) => boolean, item: Collections[K]): Promise<void>;
}
