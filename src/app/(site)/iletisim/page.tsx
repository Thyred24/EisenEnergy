import type { Metadata } from "next";
import { ContactView } from "@/features/corporate/ContactView";

export const metadata: Metadata = { title: "İletişim", description: "Eisen Energy ile iletişime geçin." };
export default async function Page({ searchParams }: { searchParams: Promise<{ konu?: string; urun?: string }> }) {
  const sp = await searchParams;
  return <ContactView topic={sp.konu} product={sp.urun} />;
}
