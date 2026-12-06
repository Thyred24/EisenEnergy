import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { ContactView } from "@/features/corporate/ContactView";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "contact" });
export default async function Page({ searchParams }: { searchParams: Promise<{ konu?: string; urun?: string }> }) {
  const sp = await searchParams;
  return <ContactView topic={sp.konu} product={sp.urun} />;
}
