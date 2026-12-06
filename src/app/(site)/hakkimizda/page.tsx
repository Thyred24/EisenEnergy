import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { AboutView } from "@/features/corporate/CorporateViews";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "about" });
export default function Page() { return <AboutView />; }
