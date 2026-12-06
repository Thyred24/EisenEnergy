import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SolutionDetailView } from "@/features/corporate/CorporateViews";
import { getSolution } from "@/content/solutions";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";
import { getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/i18n/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = getSolution((await params).slug, await getLocale());
  return s ? localizedMetadata({ title: s.name, description: s.lead }) : {};
}

export default async function Page({ params }: Props) {
  const locale = await getLocale();
  const s = getSolution((await params).slug, locale);
  if (!s) notFound();
  const products = (await getCatalog(getStore(), { locale })).filter((p) => p.category === s.productCategory);
  return <SolutionDetailView solution={s} products={products} />;
}
