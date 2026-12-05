"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { PageHero } from "@/components/PageHero";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";
import { formatDate } from "@/lib/format";
import type { PublicProjectStatus } from "@/lib/services/projects";

export function ProjectTrackView() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  const [data, setData] = useState<PublicProjectStatus | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (code.trim().length < 8) { setErr("Takip numaranızı giriniz (EE-T-… ile başlar)."); setState("error"); setData(null); return; }
    setState("loading"); setErr(""); setData(null);
    const r = await postJson<PublicProjectStatus>("/api/projects/track", { code });
    if (r.ok && r.data) { setData(r.data); setState("idle"); }
    else { setErr(r.error ?? "Sorgu başarısız."); setState("error"); }
  }

  return (
    <>
      <PageHero eyebrow="Proje takip" title="Projenizin aşamasını görün" crumbs={[{ label: "Proje takip" }]}
        lead="Teklif talebinizden sonra size verilen takip numarasını girin. Hesap gerekmez; bu ekranda yalnızca projenin aşaması gösterilir." />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container container--narrow stack-lg">
          <form className="form-section stack" onSubmit={submit} noValidate>
            <Field id="track-code" label="Takip numarası" required hint="Örnek biçim: EE-T-ABCD-EFGH-JKLM-NPQR · E-postanızda da yer alır.">
              <input id="track-code" className="input mono" autoComplete="off" spellCheck={false} placeholder="EE-T-…" value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} aria-invalid={state === "error" || undefined} />
            </Field>
            {state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{err}</span></div>}
            <div><button className="btn btn--primary" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> Sorgulanıyor…</> : <>Sorgula <Icon name="search" /></>}</button></div>
          </form>

          {data && (
            <div className="card card--pad stack-lg" aria-live="polite">
              <div className="stack-sm">
                <span className="eyebrow">Güncel aşama</span>
                <h2 className="h2">{data.stage}</h2>
                <p className="muted">{data.stageText}</p>
              </div>
              <ol className="track-steps" aria-label="Proje aşamaları">
                {data.steps.map((s, i) => (
                  <li key={s} className={i < data.step ? "done" : i === data.step ? "current" : ""} aria-current={i === data.step ? "step" : undefined}>
                    <span className="num">{i < data.step ? <Icon name="check" /> : i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
              <div className="grid-2">
                <dl className="kv-list">
                  <div><dt>Talep tarihi</dt><dd>{formatDate(data.createdAt)}</dd></div>
                  <div><dt>Son güncelleme</dt><dd>{formatDate(data.updatedAt, true)}</dd></div>
                </dl>
                <ol className="timeline">{data.timeline.slice().reverse().map((t) => <li key={t.at + t.label}><time dateTime={t.at}>{formatDate(t.at, true)}</time>{t.label}</li>)}</ol>
              </div>
              <p className="muted" style={{ fontSize: ".85rem" }}>Teklif ayrıntıları ve teknik yazışmalar güvenlik nedeniyle bu ekranda gösterilmez; e-posta adresinize iletilir. Sorularınız için <Link href="/iletisim" className="accent">bize yazın</Link>.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
