import type { Metadata } from "next";
import { OrderTrackView } from "@/features/shop/OrderViews";

export const metadata: Metadata = { title: "Sipariş takip", robots: { index: false } };
export default function Page() { return <OrderTrackView />; }
