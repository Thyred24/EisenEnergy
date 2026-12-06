"use client";
import { Link, useI18n } from "@/i18n/client";
import { Icon } from "@/components/Icon";

export function NotFoundView() {
  const { m } = useI18n();
  const t = m.pages.notFound;
  return (
    <section className="section" style={{ paddingTop: "calc(var(--header-h) + 96px)", minHeight: "70vh" }}>
      <div className="container container--narrow stack-lg" style={{ textAlign: "center" }}>
        <span className="eyebrow" style={{ justifyContent: "center" }}>{t.eyebrow}</span>
        <h1 className="display metal">{t.title}</h1>
        <p className="lead" style={{ margin: "0 auto" }}>{t.lead}</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/" className="btn btn--primary"><Icon name="home" /> {m.common.home}</Link>
          <Link href="/urunler" className="btn btn--ghost">{m.nav.products}</Link>
        </div>
      </div>
    </section>
  );
}
