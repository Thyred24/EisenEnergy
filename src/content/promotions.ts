/**
 * PROMOSYON KODLARI
 * ─────────────────────────────────────────────────────────────
 * Şirketçe ONAYLANMIŞ kampanyalar buraya eklenir. Liste boş olduğu sürece
 * ödeme sayfasındaki promosyon alanı "henüz etkin değil" olarak gösterilir ve
 * hiçbir kod kabul edilmez. Kod, oran/tutar ve koşullar yalnızca sunucuda
 * değerlendirilir; tarayıcıdan gelen indirim değerine asla güvenilmez.
 *
 * Örnek kural (yorum satırı — gerçek kampanya değildir):
 * {
 *   code: "ORNEK10",
 *   description: "Örnek: tüm ürünlerde %10",
 *   type: "percent",          // "percent" | "fixed"
 *   value: 10,                // percent → 0-100, fixed → para birimi tutarı
 *   validFrom: "2027-01-01",  // dahil, isteğe bağlı
 *   validUntil: "2027-01-31", // dahil, isteğe bağlı
 *   minSubtotal: 5000,        // isteğe bağlı
 *   maxRedemptions: 100,      // isteğe bağlı (sipariş kayıtlarından sayılır)
 *   active: true,
 * }
 */
export interface PromotionRule {
  code: string;
  description: string;
  type: "percent" | "fixed";
  value: number;
  validFrom?: string;
  validUntil?: string;
  minSubtotal?: number;
  maxRedemptions?: number;
  active: boolean;
}

export const promotions: PromotionRule[] = [];
