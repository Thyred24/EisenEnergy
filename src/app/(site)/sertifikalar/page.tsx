import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CertificatesView } from "@/features/corporate/CorporateViews";
import { hasTrustContent } from "@/content/certificates";

export const metadata: Metadata = { title: "Sertifikalar ve Referanslar" };
// Doğrulanmış içerik yoksa sayfa yayımlanmaz
export default function Page() {
  if (!hasTrustContent) notFound();
  return <CertificatesView />;
}
