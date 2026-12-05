import type { Metadata } from "next";
import { CartPageView } from "@/features/shop/CartPageView";

export const metadata: Metadata = { title: "Sepet", robots: { index: false } };
export default function Page() { return <CartPageView />; }
