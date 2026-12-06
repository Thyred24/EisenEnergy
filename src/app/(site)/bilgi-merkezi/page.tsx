import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { KnowledgeView } from "@/features/corporate/CorporateViews";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "knowledge" });
export default function Page() { return <KnowledgeView />; }
