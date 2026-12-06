import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalView } from "@/features/corporate/CorporateViews";
import { getLegalPage } from "@/content/legal";
import { getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/i18n/seo";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getLegalPage((await params).slug, await getLocale());
  return p ? localizedMetadata({ title: p.title, description: p.summary, index: p.approved }) : {};
}
export default async function Page({ params }: Props) {
  const p = getLegalPage((await params).slug, await getLocale());
  if (!p) notFound();
  return <LegalView page={p} />;
}
