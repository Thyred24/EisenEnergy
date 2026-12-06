import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { CheckoutView } from "@/features/shop/CheckoutView";
import { getPaymentProvider } from "@/lib/payments";
import { promotions } from "@/content/promotions";
import { promotionsEnabled } from "@/lib/services/promotions";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "checkout", index: false });
export default function Page() {
  const p = getPaymentProvider();
  return <CheckoutView payment={{ mode: p.mode, label: p.label }} promoEnabled={promotionsEnabled(promotions)} />;
}
