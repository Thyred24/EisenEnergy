import { HomeView } from "@/features/corporate/HomeView";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";

export default async function HomePage() {
  const catalog = await getCatalog(getStore());
  return <HomeView featured={catalog.filter((p) => p.featured).slice(0, 4)} />;
}
