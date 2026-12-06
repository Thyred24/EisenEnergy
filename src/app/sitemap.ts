import type { MetadataRoute } from "next";
import { productIndex } from "@/content/products";
import { solutionSlugs } from "@/content/solutions";
import { articleSlugs } from "@/content/articles";
import { locales, localizePath, defaultLocale } from "@/i18n/config";

/** Her sayfa üç dilde listelenir; her kayıt hreflang alternatiflerini de taşır */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const paths = ["/", "/hakkimizda", "/uretim-ve-kalite", "/cozumler", "/urunler", "/proje-olustur", "/bilgi-merkezi", "/sss", "/iletisim",
    ...solutionSlugs.map((s) => `/cozumler/${s}`), ...productIndex.map((p) => `/urunler/${p.slug}`), ...articleSlugs.map((a) => `/bilgi-merkezi/${a}`)];
  return paths.flatMap((p) => {
    const languages = Object.fromEntries([...locales.map((l) => [l, `${base}${localizePath(p, l)}`]), ["x-default", `${base}${localizePath(p, defaultLocale)}`]]);
    return locales.map((l) => ({
      url: `${base}${localizePath(p, l)}`,
      changeFrequency: "weekly" as const,
      priority: p === "/" ? 1 : 0.7,
      alternates: { languages },
    }));
  });
}
