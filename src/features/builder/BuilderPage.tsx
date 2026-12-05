import { ProjectBuilder } from "./ProjectBuilder";
import { PageHero } from "@/components/PageHero";
import { Icon } from "@/components/Icon";

export function BuilderPage({ initialUseCase }: { initialUseCase?: string }) {
  return (
    <>
      <PageHero eyebrow="Akıllı proje oluşturucu" title={<><span className="metal">Batarya sisteminizi</span> <span className="accent">birlikte tanımlayalım.</span></>}
        crumbs={[{ label: "Proje Oluşturucu" }]}
        lead="İhtiyacınızı anlatın, birkaç soruyu yanıtlayın; önerilen sistem yaklaşımını gerekçeleriyle görün. Dilerseniz üyelik olmadan teklif isteyin.">
        <div className="row" style={{ marginTop: 22, gap: "10px 22px", fontSize: ".86rem", color: "var(--text-dim)" }}>
          <span className="row" style={{ gap: 8 }}><Icon name="check" width={16} height={16} style={{ color: "var(--green)" }} /> Yaklaşık 3–5 dakika</span>
          <span className="row" style={{ gap: 8 }}><Icon name="check" width={16} height={16} style={{ color: "var(--green)" }} /> Üyelik gerekmez</span>
          <span className="row" style={{ gap: 8 }}><Icon name="shield" width={16} height={16} style={{ color: "var(--green)" }} /> Sonuçlar mühendis onayından geçer</span>
        </div>
      </PageHero>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container"><ProjectBuilder initialUseCase={initialUseCase} /></div>
      </section>
    </>
  );
}
