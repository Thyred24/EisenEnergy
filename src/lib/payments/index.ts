import "server-only";
import type { PaymentProvider } from "../services/deps";

/**
 * Ödeme sağlayıcı seçimi.
 * PAYMENT_PROVIDER boşsa TEST MODU döner: gerçek tahsilat yapılmaz.
 * Bir sağlayıcı adı girilip adaptörü henüz yazılmamışsa "unavailable" döner ve
 * ödeme adımı kapatılır — çalışmayan bir entegrasyon çalışıyormuş gibi gösterilmez.
 */
const implemented: Record<string, PaymentProvider> = {
  // Örn. iyzico: { name: "iyzico", mode: "live", label: "iyzico ile güvenli ödeme" }
  // Adaptör: kart verisi sağlayıcının barındırılan ödeme sayfası / form
  // bileşeninde alınmalı, sunucu yalnızca token ve sonuç doğrulamasını yapmalıdır.
};

export function getPaymentProvider(): PaymentProvider {
  const name = (process.env.PAYMENT_PROVIDER || "").trim().toLowerCase();
  if (!name) return { name: "test", mode: "test", label: "Test modu — gerçek ödeme alınmaz" };
  return implemented[name] ?? { name, mode: "unavailable", label: `${name} entegrasyonu henüz tamamlanmadı` };
}
