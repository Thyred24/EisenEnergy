import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { BuilderPage } from "@/features/builder/BuilderPage";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "builder" });
export default async function Page({ searchParams }: { searchParams: Promise<{ alan?: string }> }) {
  const { alan } = await searchParams;
  return <BuilderPage initialUseCase={alan} />;
}
