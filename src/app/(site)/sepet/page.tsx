import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { CartPageView } from "@/features/shop/CartPageView";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "cart", index: false });
export default function Page() { return <CartPageView />; }
