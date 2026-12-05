import type { MetadataRoute } from "next";
import { products } from "@/content/products";
import { solutions } from "@/content/solutions";
import { articles } from "@/content/articles";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const paths = ["", "/hakkimizda", "/uretim-ve-kalite", "/cozumler", "/urunler", "/proje-olustur", "/bilgi-merkezi", "/sss", "/iletisim",
    ...solutions.map((s) => `/cozumler/${s.slug}`), ...products.map((p) => `/urunler/${p.slug}`), ...articles.map((a) => `/bilgi-merkezi/${a.slug}`)];
  return paths.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.7 }));
}
