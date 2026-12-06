import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CircuitBackground } from "@/components/CircuitBackground";
import { RevealObserver } from "@/components/RevealObserver";
import { CartProvider } from "@/features/shop/cart";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";
import { getI18n } from "@/i18n/server";

// Fiyat/stok değişiklikleri yönetim panelinden anında yansısın
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { locale, m } = await getI18n();
  const catalog = await getCatalog(getStore(), { locale });
  return (
    <CartProvider catalog={catalog}>
      <a href="#icerik" className="skip-link">{m.common.skip}</a>
      <CircuitBackground />
      <div className="site-shell">
        <Header />
        <main id="icerik" className="site-main">{children}</main>
        <Footer />
      </div>
      <RevealObserver />
    </CartProvider>
  );
}
