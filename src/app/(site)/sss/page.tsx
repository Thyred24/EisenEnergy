import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { FaqView } from "@/features/corporate/CorporateViews";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "faq" });
export default function Page() { return <FaqView />; }
