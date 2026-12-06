import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { OrderTrackView } from "@/features/shop/OrderViews";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "orderTrack", index: false });
export default function Page() { return <OrderTrackView />; }
