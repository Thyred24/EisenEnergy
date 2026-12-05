import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LegalView } from "@/features/corporate/CorporateViews";
import { getLegalPage } from "@/content/legal";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getLegalPage((await params).slug);
  return p ? { title: p.title, robots: { index: p.approved } } : {};
}
export default async function Page({ params }: Props) {
  const p = getLegalPage((await params).slug);
  if (!p) notFound();
  return <LegalView page={p} />;
}
