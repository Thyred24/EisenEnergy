import type { Metadata } from "next";
import { SolutionsView } from "@/features/corporate/CorporateViews";

export const metadata: Metadata = { title: "Kullanım Alanları ve Çözümler", description: "Enerji depolama, mikromobilite, savunma ve endüstriyel uygulamalar için batarya çözümleri." };
export default function Page() { return <SolutionsView />; }
