"use client";
import type { ReactNode } from "react";
import { Link, useI18n } from "@/i18n/client";

export function PageHero({ eyebrow, title, lead, crumbs, children }: {
  eyebrow: string; title: ReactNode; lead?: ReactNode; crumbs?: { href?: string; label: string }[]; children?: ReactNode;
}) {
  const { m } = useI18n();
  return (
    <section className="page-hero">
      <div className="container hero-load">
        {crumbs && (
          <nav className="crumbs" aria-label={m.common.breadcrumb}>
            <Link href="/">{m.common.home}</Link>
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

export function Pending({ children }: { children?: ReactNode }) {
  const { m } = useI18n();
  return <span className="pending">● {children ?? m.common.pendingDefault}</span>;
}
