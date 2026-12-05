import type { Metadata } from "next";
import { KnowledgeView } from "@/features/corporate/CorporateViews";

export const metadata: Metadata = { title: "Bilgi Merkezi", description: "Batarya teknolojisi üzerine teknik rehberler ve uygulama notları." };
export default function Page() { return <KnowledgeView />; }
