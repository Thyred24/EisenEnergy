import type { Metadata } from "next";
import { BuilderPage } from "@/features/builder/BuilderPage";

export const metadata: Metadata = { title: "Akıllı Batarya Proje Oluşturucu", description: "İhtiyacınızı anlatın; batarya sisteminiz için ön değerlendirme oluşturun ve teklif isteyin." };
export default async function Page({ searchParams }: { searchParams: Promise<{ alan?: string }> }) {
  const { alan } = await searchParams;
  return <BuilderPage initialUseCase={alan} />;
}
