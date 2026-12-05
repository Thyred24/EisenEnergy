import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CircuitBackground } from "@/components/CircuitBackground";
import { RevealObserver } from "@/components/RevealObserver";
import { CartProvider } from "@/features/shop/cart";
import { getCatalog } from "@/lib/services/catalog";
import { getStore } from "@/lib/store/server";

// Fiyat/stok değişiklikleri yönetim panelinden anında yansısın
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog(getStore());
  return (
    <CartProvider catalog={catalog}>
      <a href="#icerik" className="skip-link">İçeriğe geç</a>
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
