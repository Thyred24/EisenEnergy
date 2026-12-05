import type { Metadata } from "next";
import { OrderCompleteView } from "@/features/shop/OrderViews";

export const metadata: Metadata = { title: "Sipariş alındı", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ no?: string }> }) {
  const { no } = await searchParams;
  return <OrderCompleteView number={no} />;
}
