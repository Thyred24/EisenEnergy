import type { MetadataRoute } from "next";
import { locales, localizePath } from "@/i18n/config";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const priv = ["/yonetim", "/sepet", "/odeme", "/siparis-tamamlandi"];
  const disallow = ["/api", ...locales.flatMap((l) => priv.map((p) => localizePath(p, l)))];
  return { rules: [{ userAgent: "*", allow: "/", disallow: Array.from(new Set(disallow)) }], sitemap: `${base}/sitemap.xml` };
}
