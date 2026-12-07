import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { CheckoutView } from "@/features/shop/CheckoutView";
import { getPaymentProvider } from "@/lib/payments";
import { promotions } from "@/content/promotions";
import { promotionsEnabled } from "@/lib/services/promotions";
import { getDeps } from "@/lib/server";
import { orderVerificationEnabled } from "@/lib/services/orderVerification";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "checkout", index: false });
export default function Page() {
  const p = getPaymentProvider();
  // E-posta teslim yolu tanımlıysa ödeme öncesi doğrulama kodu zorunludur
  return <CheckoutView payment={{ mode: p.mode, label: p.label }} promoEnabled={promotionsEnabled(promotions)} verifyEmail={orderVerificationEnabled(getDeps())} />;
}
