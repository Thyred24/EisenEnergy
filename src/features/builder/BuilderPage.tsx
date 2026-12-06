"use client";
import { ProjectBuilder } from "./ProjectBuilder";
import { PageHero } from "@/components/PageHero";
import { Icon } from "@/components/Icon";
import { useI18n } from "@/i18n/client";

export function BuilderPage({ initialUseCase }: { initialUseCase?: string }) {
  const { m } = useI18n();
  const b = m.builder;
  const icons = ["check", "check", "shield"] as const;
  return (
    <>
      <PageHero eyebrow={b.pageEyebrow} title={<><span className="metal">{b.pageTitleA}</span> <span className="accent">{b.pageTitleB}</span></>}
        crumbs={[{ label: b.pageCrumb }]} lead={b.pageLead}>
        <div className="row" style={{ marginTop: 22, gap: "10px 22px", fontSize: ".86rem", color: "var(--text-dim)" }}>
          {b.pageMeta.map((t, i) => <span key={t} className="row" style={{ gap: 8 }}><Icon name={icons[i]} width={16} height={16} style={{ color: "var(--green)" }} /> {t}</span>)}
        </div>
      </PageHero>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container"><ProjectBuilder initialUseCase={initialUseCase} /></div>
      </section>
    </>
  );
}
