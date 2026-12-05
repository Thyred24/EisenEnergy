import type { Metadata } from "next";
import { CatalogView } from "@/features/shop/CatalogView";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";

export const metadata: Metadata = { title: "Ürünler", description: "Batarya ve enerji ürünleri kataloğu." };

export default async function Page({ searchParams }: { searchParams: Promise<{ kategori?: string; q?: string }> }) {
  const sp = await searchParams;
  return <CatalogView products={await getCatalog(getStore())} initialCategory={sp.kategori} initialQuery={sp.q} />;
}
