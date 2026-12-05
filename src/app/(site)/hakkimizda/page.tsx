import type { Metadata } from "next";
import { AboutView } from "@/features/corporate/CorporateViews";

export const metadata: Metadata = { title: "Hakkımızda", description: "Eisen Energy: enerji depolama, mikromobilite, savunma ve endüstriyel uygulamalar için lityum batarya çözümleri." };
export default function Page() { return <AboutView />; }
