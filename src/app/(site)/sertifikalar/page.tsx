import type { Metadata } from "next";
import { localizedMetadata } from "@/i18n/seo";
import { notFound } from "next/navigation";
import { CertificatesView } from "@/features/corporate/CorporateViews";
import { hasTrustContent } from "@/content/certificates";

export const generateMetadata = (): Promise<Metadata> => localizedMetadata({ key: "certs" });
// Doğrulanmış içerik yoksa sayfa yayımlanmaz
export default function Page() {
  if (!hasTrustContent) notFound();
  return <CertificatesView />;
}
