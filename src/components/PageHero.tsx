import Link from "next/link";
import type { ReactNode } from "react";

export function PageHero({ eyebrow, title, lead, crumbs, children }: {
  eyebrow: string; title: ReactNode; lead?: ReactNode; crumbs?: { href?: string; label: string }[]; children?: ReactNode;
}) {
  return (
    <section className="page-hero">
      <div className="container hero-load">
        {crumbs && (
          <nav className="crumbs" aria-label="Sayfa konumu">
            <Link href="/">Ana sayfa</Link>
            {crumbs.map((c) => (
              <span key={c.label} className="row" style={{ gap: 8 }}>
                <span aria-hidden="true">/</span>
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        <div style={{ marginTop: crumbs ? 28 : 0 }}><span className="eyebrow">{eyebrow}</span></div>
        <h1 className="h1">{title}</h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}

export function Pending({ children = "Doğrulanmış içerik bekleniyor" }: { children?: ReactNode }) {
  return <span className="pending">● {children}</span>;
}
