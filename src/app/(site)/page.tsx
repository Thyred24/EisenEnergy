import type { Metadata } from "next";
import { HomeView } from "@/features/corporate/HomeView";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";
import { getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/i18n/seo";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata();

export default async function HomePage() {
  const catalog = await getCatalog(getStore(), { locale: await getLocale() });
  return <HomeView featured={catalog.filter((p) => p.featured).slice(0, 4)} />;
}
