import type { Metadata } from "next";
import { QualityView } from "@/features/corporate/CorporateViews";

export const metadata: Metadata = { title: "Üretim ve Kalite", description: "Tasarımdan teslimata batarya sistemi geliştirme süreç yaklaşımımız." };
export default function Page() { return <QualityView />; }
