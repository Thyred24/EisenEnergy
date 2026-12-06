import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { OrderCompleteView } from "@/features/shop/OrderViews";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "orderDone", index: false });
export default async function Page({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const { no } = await searchParams;
  return <OrderCompleteView number={no} />;
}
