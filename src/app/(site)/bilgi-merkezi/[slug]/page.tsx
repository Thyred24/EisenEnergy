import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/features/corporate/CorporateViews";
import { getArticle } from "@/content/articles";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArticle((await params).slug);
  return a ? { title: a.title, description: a.excerpt } : {};
}
export default async function Page({ params }: Props) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  return <ArticleView article={a} />;
}
