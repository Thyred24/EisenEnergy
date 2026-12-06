import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { CatalogView } from "@/features/shop/CatalogView";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";
import { getLocale } from "@/i18n/server";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "products" });

export default async function Page({ searchParams }: { searchParams: Promise<{ kategori?: string; q?: string }> }) {
  const sp = await searchParams;
  const locale = await getLocale();
  return <CatalogView products={await getCatalog(getStore(), { locale })} initialCategory={sp.kategori} initialQuery={sp.q} />;
}
