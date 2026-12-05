import type { Metadata } from "next";
import { CheckoutView } from "@/features/shop/CheckoutView";
import { getPaymentProvider } from "@/lib/payments";
import { promotions } from "@/content/promotions";
import { promotionsEnabled } from "@/lib/services/promotions";

export const metadata: Metadata = { title: "Ödeme", robots: { index: false } };
export default function Page() {
  const p = getPaymentProvider();
  return <CheckoutView payment={{ mode: p.mode, label: p.label }} promoEnabled={promotionsEnabled(promotions)} />;
}
