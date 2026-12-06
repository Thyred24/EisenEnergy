import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailView } from "@/features/shop/ProductDetailView";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";
import { getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/i18n/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getCatalog(getStore(), { locale: await getLocale() })).find((x) => x.slug === slug);
  return p ? localizedMetadata({ title: p.name, description: p.summary }) : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const catalog = await getCatalog(getStore(), { locale: await getLocale() });
  const product = catalog.find((p) => p.slug === slug);
  if (!product) notFound();
  const related = catalog.filter((p) => p.id !== product.id && p.category === product.category).slice(0, 3);
  return <ProductDetailView product={product} related={related.length ? related : catalog.filter((p) => p.id !== product.id && p.featured).slice(0, 3)} />;
}
