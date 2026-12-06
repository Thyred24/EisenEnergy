import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { QualityView } from "@/features/corporate/CorporateViews";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "quality" });
export default function Page() { return <QualityView />; }
