import type { Metadata, Viewport } from "next";
// Yazı tipleri npm paketleriyle projeye gömülüdür: derleme ve çalışma sırasında Google'a istek atılmaz
import "@fontsource-variable/sora/index.css";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-ext-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-ext-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-ext-600.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
import "@fontsource/ibm-plex-sans/latin-ext-700.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-ext-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "@fontsource/ibm-plex-mono/latin-ext-500.css";
import { siteConfig } from "@/lib/config";
import { getI18n } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";
import { localizedMetadata } from "@/i18n/seo";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/components.css";
import "@/styles/layout.css";
import "@/styles/pages.css";
import "@/styles/admin.css";


const siteUrl = process.env.SITE_URL || "http://localhost:3000";

export async function generateMetadata(): Promise<Metadata> {
  const { m } = await getI18n();
  return {
    ...(await localizedMetadata()),
    metadataBase: new URL(siteUrl),
    title: { default: m.meta.siteTitle, template: `%s | ${siteConfig.name}` },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#121417", colorScheme: "dark" };

/** Dil, middleware'in ilettiği başlıktan gelir: <html lang> ve tüm arayüz metinleri buna göre */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, m } = await getI18n();
  return (
    <html lang={locale}>
      <body>
        <I18nProvider locale={locale} messages={m}>{children}</I18nProvider>
      </body>
    </html>
  );
}
