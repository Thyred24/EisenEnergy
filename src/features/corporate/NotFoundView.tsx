import Link from "next/link";
import { Icon } from "@/components/Icon";

export function NotFoundView() {
  return (
    <section className="section" style={{ paddingTop: "calc(var(--header-h) + 96px)", minHeight: "70vh" }}>
      <div className="container container--narrow stack-lg" style={{ textAlign: "center" }}>
        <span className="eyebrow" style={{ justifyContent: "center" }}>Hata 404</span>
        <h1 className="display metal">Bu sayfa devre dışı.</h1>
        <p className="lead" style={{ margin: "0 auto" }}>Aradığınız sayfa taşınmış veya hiç var olmamış olabilir.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/" className="btn btn--primary"><Icon name="home" /> Ana sayfa</Link>
          <Link href="/urunler" className="btn btn--ghost">Ürünler</Link>
        </div>
      </div>
    </section>
  );
}
