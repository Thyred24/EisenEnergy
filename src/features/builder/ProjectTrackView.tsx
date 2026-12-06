"use client";
import { useState, type FormEvent } from "react";
import { Link, useI18n } from "@/i18n/client";
import { PageHero } from "@/components/PageHero";
import { Field } from "@/components/Field";
import { Icon } from "@/components/Icon";
import { postJson } from "@/lib/client/api";
import type { PublicProjectStatus } from "@/lib/services/projects";

export function ProjectTrackView() {
  const { m, locale, date } = useI18n();
  const b = m.builder;
  const st = m.status;
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [err, setErr] = useState("");
  const [data, setData] = useState<PublicProjectStatus | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (code.trim().length < 8) { setErr(b.tInvalid); setState("error"); setData(null); return; }
    setState("loading"); setErr(""); setData(null);
    const r = await postJson<PublicProjectStatus>("/api/projects/track", { code }, locale);
    if (r.ok && r.data) { setData(r.data); setState("idle"); }
    else { setErr(r.error ?? b.tFailed); setState("error"); }
  }

  const stage = data ? st.publicStage[data.status] : null;

  return (
    <>
      <PageHero eyebrow={b.tEyebrow} title={b.tTitle} crumbs={[{ label: b.tEyebrow }]} lead={b.tLead} />
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="container container--narrow stack-lg">
          <form className="form-section stack" onSubmit={submit} noValidate>
            <Field id="track-code" label={b.tCode} required hint={b.tCodeHint}>
              <input id="track-code" className="input mono" autoComplete="off" spellCheck={false} placeholder="EE-T-…" value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} aria-invalid={state === "error" || undefined} />
            </Field>
            {state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{err}</span></div>}
            <div><button className="btn btn--primary" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> {b.tQuerying}</> : <>{b.tQuery} <Icon name="search" /></>}</button></div>
            <p className="muted" style={{ fontSize: ".82rem" }}>{b.tLost}</p>
          </form>

          {data && stage && (
            <div className="card card--pad stack-lg" aria-live="polite">
              <div className="stack-sm">
                <span className="eyebrow">{b.tCurrent}</span>
                <h2 className="h2">{stage.label}</h2>
                <p className="muted">{stage.text}</p>
              </div>
              <ol className="track-steps" aria-label={b.tStepsAria}>
                {st.publicSteps.map((s, i) => (
                  <li key={s} className={i < data.step ? "done" : i === data.step ? "current" : ""} aria-current={i === data.step ? "step" : undefined}>
                    <span className="num">{i < data.step ? <Icon name="check" /> : i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
              <div className="grid-2">
                <dl className="kv-list">
                  <div><dt>{b.tDate}</dt><dd>{date(data.createdAt)}</dd></div>
                  <div><dt>{b.tLastUpdate}</dt><dd>{date(data.updatedAt, true)}</dd></div>
                </dl>
                <div>
                  <h3 className="eyebrow" style={{ marginBottom: 10 }}>{b.tTimeline}</h3>
                  <ol className="timeline">{data.timeline.slice().reverse().map((t) => <li key={t.at + t.status}><time dateTime={t.at}>{date(t.at, true)}</time>{st.publicStage[t.status].label}</li>)}</ol>
                </div>
              </div>
              <p className="muted" style={{ fontSize: ".85rem" }}>{b.tPrivacy} {b.tFoot} <Link href="/iletisim" className="accent">{b.tWriteUs}</Link>.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
