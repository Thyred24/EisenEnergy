import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SolutionDetailView } from "@/features/corporate/CorporateViews";
import { getSolution } from "@/content/solutions";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = getSolution((await params).slug);
  return s ? { title: s.name, description: s.lead } : {};
}

export default async function Page({ params }: Props) {
  const s = getSolution((await params).slug);
  if (!s) notFound();
  const products = (await getCatalog(getStore())).filter((p) => p.category === s.productCategory);
  return <SolutionDetailView solution={s} products={products} />;
}
