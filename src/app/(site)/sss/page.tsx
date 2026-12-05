import type { Metadata } from "next";
import { FaqView } from "@/features/corporate/CorporateViews";

export const metadata: Metadata = { title: "Sıkça Sorulan Sorular" };
export default function Page() { return <FaqView />; }
