import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { SolutionsView } from "@/features/corporate/CorporateViews";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "solutions" });
export default function Page() { return <SolutionsView />; }
