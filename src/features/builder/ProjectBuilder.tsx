"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { Field } from "@/components/Field";
import { postJson } from "@/lib/client/api";
import { emptyInput, summarizeLoads, fmtWh, fmtW } from "@/lib/sizing/common";
import { engineText } from "@/lib/sizing/text";
import { useI18n } from "@/i18n/client";
import type { ChargeSource, CustomerReport, Environment, Issue, LoadItem, ProjectInput, UseCase, VoltageChoice } from "@/lib/sizing/types";
import { ResultView } from "./ResultView";

const STEP_COUNT = 7;
const USE_CASES: UseCase[] = ["ess", "solar", "mobile-living", "marine", "micromobility", "industrial", "defense", "other"];
const ENVIRONMENTS: Environment[] = ["indoor", "outdoor", "vehicle", "marine", "field"];
const SOURCES: ChargeSource[] = ["grid", "solar", "generator", "vehicle", "other"];

const FIELD_STEP: Record<string, number> = { useCase: 1, loads: 2, peakPowerW: 2, runtimeHours: 3, voltage: 3, chargeSources: 3, temp: 4, environment: 4 };
/** Hangi girdi değişince hangi sorun alanı "düzeltildi" sayılır */
const FIELD_OF: Partial<Record<keyof ProjectInput, string>> = {
  useCase: "useCase", loads: "loads", loadMode: "loads", directPowerW: "loads", directEnergyWh: "loads", acLoads: "loads",
  peakPowerW: "peakPowerW", voltage: "voltage", customVoltage: "voltage", runtimeHours: "runtimeHours", autonomyDays: "runtimeHours",
  chargeSources: "chargeSources", tempMin: "temp", tempMax: "temp", environment: "environment",
};
const isBlocking = (i: Issue) => i.level === "missing" || i.level === "conflict";

const useCaseIcons: Record<UseCase, IconName> = { ess: "storage", solar: "sun", "mobile-living": "car", marine: "wave", micromobility: "mobility", industrial: "factory", defense: "shield", other: "sparkle" };
const envIcons: Record<Environment, IconName> = { indoor: "home", outdoor: "sun", vehicle: "car", marine: "wave", field: "shield" };
const sourceIcons: Record<ChargeSource, IconName> = { grid: "plug", solar: "sun", generator: "bolt", vehicle: "car", other: "sparkle" };

/** Hazır yük örnekleri: tipik değerler (adları sözlükten, aynı sırada) */
const PRESET_VALUES: Omit<LoadItem, "id" | "name">[] = [
  { watts: 10, qty: 6, hoursPerDay: 5 },
  { watts: 50, qty: 1, hoursPerDay: 24 },
  { watts: 65, qty: 1, hoursPerDay: 4 },
  { watts: 12, qty: 1, hoursPerDay: 24 },
  { watts: 400, qty: 1, hoursPerDay: 0.5 },
  { watts: 100, qty: 1, hoursPerDay: 3 },
  { watts: 800, qty: 1, hoursPerDay: 2 },
];

const DRAFT_KEY = "ee_builder_draft_v1";
let uid = 0;
const newLoad = (p?: Partial<LoadItem>): LoadItem => ({ id: `l${Date.now().toString(36)}${uid++}`, name: "", watts: null, qty: 1, hoursPerDay: null, ...p });
const numVal = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

interface ReviewData { issues: Issue[]; customer: CustomerReport }

export function ProjectBuilder({ initialUseCase }: { initialUseCase?: string }) {
  const { m, fmt, locale } = useI18n();
  const b = m.builder;
  const E = engineText[locale];
  const [input, setInput] = useState<ProjectInput>(() => {
    const base = emptyInput();
    if (initialUseCase && (USE_CASES as string[]).includes(initialUseCase)) base.useCase = initialUseCase as UseCase;
    return base;
  });
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [interpret, setInterpret] = useState<{ state: "idle" | "loading" | "done" | "error"; mode?: "ai" | "rules"; found?: string[]; error?: string }>({ state: "idle" });
  const [review, setReview] = useState<{ state: "idle" | "loading" | "done" | "error"; data?: ReviewData; error?: string }>({ state: "idle" });
  const [restored, setRestored] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  /** Kontrol adımından tek bir adımı düzeltmek için açılan mod */
  const [fix, setFix] = useState<{ step: number } | null>(null);
  /** Son analizden sonra kullanıcının değiştirdiği alanlar (işaretleri kaldırmak için) */
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const lastAnalyzed = useRef("");
  const reviewRef = useRef<ReviewData | null>(null);

  // Taslak: sayfa yenilense de kaybolmasın (yalnızca bu tarayıcı oturumunda)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw) as { input: ProjectInput; step: number; maxStep: number };
        if (d?.input && !initialUseCase) { setInput({ ...emptyInput(), ...d.input }); setStep(Math.min(d.step, 4)); setMaxStep(Math.min(d.maxStep, 4)); setRestored(true); }
      }
    } catch { /* yok say */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ input, step, maxStep })); } catch { /* yok say */ }
  }, [input, step, maxStep]);

  const set = <K extends keyof ProjectInput>(k: K, v: ProjectInput[K]) => {
    setInput((p) => ({ ...p, [k]: v }));
    const f = FIELD_OF[k];
    if (f) setTouched((t) => (t.has(f) ? t : new Set(t).add(f)));
  };
  const loads = useMemo(() => summarizeLoads(input), [input]);

  const go = (n: number) => {
    setDir(n < step ? "back" : "fwd");
    setStep(n);
    setMaxStep((m) => Math.max(m, n));
    requestAnimationFrame(() => {
      const top = (panelRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 110;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
      panelRef.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    });
  };


  async function runInterpret() {
    if (input.description.trim().length < 10) { setInterpret({ state: "error", error: b.interpretShort }); return; }
    setInterpret({ state: "loading" });
    const r = await postJson<{ mode: "ai" | "rules"; patch: Partial<ProjectInput>; found: string[] }>("/api/projects/interpret", { text: input.description }, locale);
    if (!r.ok || !r.data) { setInterpret({ state: "error", error: r.error }); return; }
    const { patch, found, mode } = r.data;
    setInput((p) => {
      const next = { ...p };
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === undefined || (Array.isArray(v) && !v.length)) continue;
        (next as Record<string, unknown>)[k] = v;
      }
      if (patch.directPowerW || patch.directEnergyWh) { if (!p.loads.some((l) => l.watts)) next.loadMode = "direct"; }
      return next;
    });
    setInterpret({ state: "done", mode, found });
  }

  /** Sunucu tarafında analiz; aynı girdiler için tekrar istek atmaz */
  const runReview = useCallback(async (): Promise<ReviewData | null> => {
    // Dil değişirse rapor metinleri yeniden üretilmeli: anahtar dili de içerir
    const key = `${locale}:${JSON.stringify(input)}`;
    if (key === lastAnalyzed.current && reviewRef.current) {
      setReview({ state: "done", data: reviewRef.current });
      return reviewRef.current;
    }
    setReview((r) => ({ ...r, state: "loading" }));
    const r = await postJson<ReviewData>("/api/projects/analyze", { input }, locale);
    if (r.ok && r.data) {
      lastAnalyzed.current = key;
      reviewRef.current = r.data;
      setReview({ state: "done", data: r.data });
      setTouched(new Set());
      return r.data;
    }
    setReview({ state: "error", error: r.error });
    return null;
  }, [input, locale]);

  useEffect(() => { if (step === 5 || step === 6) void runReview(); }, [step, runReview]);

  /** Kontrol adımındaki "Düzenle": yalnızca ilgili adım açılır */
  const editField = (field: string) => {
    const target = FIELD_STEP[field];
    if (target === undefined) return;
    setFix({ step: target });
    go(target);
  };

  /** Düzeltme bitince tamamlanmış adımları dolaşmadan sonuca (sorun kaldıysa kontrole) git */
  async function finishFix() {
    const data = await runReview();
    setFix(null);
    if (data && !data.issues.some(isBlocking)) go(6);
    else go(5);
  }

  /** Son analizde bu alan için engelleyici sorun var mı (kullanıcı değiştirmediyse) */
  const flags = (field: string) => (touched.has(field) || !review.data ? [] : review.data.issues.filter((i) => i.field === field && isBlocking(i)));
  const Flag = ({ field }: { field: string }) => {
    const list = flags(field);
    if (!list.length) return null;
    return (
      <div className="field-flag" role="alert" id={`flag-${field}`}>
        <Icon name="alert" />
        <div>{list.map((i) => <p key={i.id}><strong>{i.question ?? b.missingInfo}</strong> <span>{i.message}</span></p>)}</div>
      </div>
    );
  };
  const attn = (field: string) => (flags(field).length ? "attn" : "");
  const inv = (field: string) => (flags(field).length ? true : undefined);

  /** Adım alt gezinmesi: düzeltme modunda yalnızca kaydet / kontrole dön */
  const stepNav = (back: number, next: ReactNode) => fix ? (
    <Nav>
      <button type="button" className="btn btn--quiet" onClick={() => { setFix(null); go(5); }}><Icon name="arrowLeft" /> {b.backToReview}</button>
      <button type="button" className="btn btn--primary btn--lg" onClick={finishFix} disabled={review.state === "loading"}>
        {review.state === "loading" ? <><span className="spinner" /> {b.checking}</> : <>{b.saveToResult} <Icon name="arrowRight" /></>}
      </button>
    </Nav>
  ) : (
    <Nav><BackBtn label={b.back} onClick={() => go(back)} />{next}</Nav>
  );

  const resetAll = () => {
    setInput(emptyInput()); setStep(0); setMaxStep(0); setInterpret({ state: "idle" }); setReview({ state: "idle" }); setRestored(false);
    setFix(null); setTouched(new Set()); lastAnalyzed.current = ""; reviewRef.current = null;
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* yok say */ }
  };

  const blocking = review.data?.issues.filter(isBlocking) ?? [];

  return (
    <div className="builder">
      <nav aria-label={b.stepsAria} className="builder-side">
        <ol className="builder-steps">
          {b.steps.map(([title, hint], i) => (
            <li key={i}>
              <button type="button" className={i < step ? "done" : ""} aria-current={i === step ? "step" : undefined} disabled={fix ? i !== step : i > maxStep} onClick={() => go(i)}>
                <span className="num">{i < step ? <Icon name="check" /> : i + 1}</span>
                <span>{title}<small>{hint}</small></span>
              </button>
            </li>
          ))}
        </ol>
        {maxStep > 0 && !fix && <button type="button" className="btn btn--quiet btn--sm" style={{ marginTop: 12 }} onClick={resetAll}><Icon name="trash" /> {b.restart}</button>}
      </nav>

      <div>
        <div className="builder-progress" aria-hidden="true"><i style={{ width: `${((step + 1) / STEP_COUNT) * 100}%` }} /></div>
        <p className="mono" style={{ fontSize: ".72rem", color: "var(--text-mute)", letterSpacing: ".14em", marginBottom: 12 }}>{fmt(b.stepOf, { n: step + 1, total: STEP_COUNT })}</p>
        <div className="builder-panel" ref={panelRef}>
          <div key={step} className={`step-anim ${dir === "back" ? "back" : ""}`}>
            {fix && fix.step === step && (
              <div className="notice notice--amber" style={{ marginBottom: 20 }} role="status">
                <Icon name="wrench" />
                <span><strong>{b.fixTitle}</strong> {b.fixText}</span>
              </div>
            )}
            {restored && step < 5 && !fix && (
              <div className="notice notice--plain" style={{ marginBottom: 20 }}><Icon name="info" /><span>{b.restored} <button type="button" className="accent" style={{ textDecoration: "underline" }} onClick={resetAll}>{b.newProject}</button></span></div>
            )}

            {step === 0 && (
              <StepShell title={b.s0Title} lead={b.s0Lead}>
                <Field id="description" label={b.need} hint={`${input.description.length} / 4000`}>
                  <textarea id="description" className="textarea" rows={7} maxLength={4000} placeholder={b.needPh} value={input.description} onChange={(e) => set("description", e.target.value)} />
                </Field>
                <div className="stack-sm">
                  <span className="label" style={{ fontSize: ".8rem", color: "var(--text-mute)" }}>{b.examplesLabel}</span>
                  <div className="presets">{b.examples.map((ex, i) => <button type="button" key={i} className="preset" onClick={() => set("description", ex)}>{fmt(b.example, { n: i + 1 })}</button>)}</div>
                  {locale !== "tr" && <p className="muted" style={{ fontSize: ".8rem" }}>{b.interpretLangNote}</p>}
                </div>
                {interpret.state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{interpret.error}</span></div>}
                {interpret.state === "done" && (
                  <div className="notice" role="status">
                    <Icon name="sparkle" />
                    <div className="stack-sm">
                      <span><strong>{interpret.found?.length ? b.understood : b.notFound}</strong> <span className="muted" style={{ fontSize: ".8rem" }}>({interpret.mode === "ai" ? b.viaAi : b.viaRules})</span></span>
                      {!!interpret.found?.length && <div className="found-list">{interpret.found.map((f) => <span key={f} className="badge badge--green">{f}</span>)}</div>}
                      <span className="muted" style={{ fontSize: ".82rem" }}>{b.checkLater}</span>
                    </div>
                  </div>
                )}
                <Nav>
                  <button type="button" className="btn btn--quiet" onClick={() => go(1)}>{b.skipText}</button>
                  {interpret.state === "done" ? (
                    <button type="button" className="btn btn--primary btn--lg" onClick={() => go(1)}>{b.next} <Icon name="arrowRight" /></button>
                  ) : (
                    <button type="button" className="btn btn--primary btn--lg" onClick={runInterpret} disabled={interpret.state === "loading"}>
                      {interpret.state === "loading" ? <><span className="spinner" /> {b.interpreting}</> : <><Icon name="sparkle" /> {b.interpret}</>}
                    </button>
                  )}
                </Nav>
              </StepShell>
            )}

            {step === 1 && (
              <StepShell title={b.s1Title} lead={b.s1Lead}>
                <Flag field="useCase" />
                <div className={`choice-grid ${attn("useCase")}`} role="radiogroup" aria-label={b.useCase} aria-describedby={flags("useCase").length ? "flag-useCase" : undefined}>
                  {USE_CASES.map((u) => (
                    <button type="button" key={u} role="radio" aria-checked={input.useCase === u} className="choice" onClick={() => set("useCase", u)}>
                      <Icon name={useCaseIcons[u]} /><strong>{E.useCase[u]}</strong><span>{b.useCaseHints[u]}</span>
                    </button>
                  ))}
                </div>
                <div className="form-grid">
                  <Field id="units" label={b.units} hint={b.unitsHint}>
                    <input id="units" type="number" min={1} className="input" value={input.units} onChange={(e) => set("units", Math.max(1, Math.round(Number(e.target.value) || 1)))} />
                  </Field>
                  <Field id="timeline" label={b.timeline}>
                    <select id="timeline" className="select" value={input.timeline} onChange={(e) => set("timeline", e.target.value)}>
                      {b.timelineOpts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </Field>
                </div>
                {stepNav(0, <NextBtn label={b.next} onClick={() => go(2)} />)}
              </StepShell>
            )}

            {step === 2 && (
              <StepShell title={b.s2Title} lead={b.s2Lead}>
                <Flag field="loads" />
                <div className="segmented" role="group" aria-label={b.inputMode}>
                  <button type="button" aria-pressed={input.loadMode === "list"} onClick={() => set("loadMode", "list")}>{b.deviceList}</button>
                  <button type="button" aria-pressed={input.loadMode === "direct"} onClick={() => set("loadMode", "direct")}>{b.totalValue}</button>
                </div>
                {input.loadMode === "list" ? (
                  <div className="stack">
                    <div className="load-table">
                      <div className="load-row head"><span>{b.colDevice}</span><span>{b.colPower}</span><span>{b.colQty}</span><span>{b.colHours}</span><span /></div>
                      {input.loads.map((l, idx) => (
                        <div className="load-row" key={l.id}>
                          <input className="input" aria-label={fmt(b.devName, { n: idx + 1 })} placeholder={b.devNamePh} value={l.name} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, name: e.target.value } : x)))} />
                          <div className="input-group"><input className="input" type="number" min={0} inputMode="decimal" aria-label={fmt(b.devPower, { n: idx + 1 })} placeholder="0" value={l.watts ?? ""} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, watts: numVal(e.target.value) } : x)))} /><span className="unit">W</span></div>
                          <div className="input-group"><input className="input" type="number" min={1} aria-label={fmt(b.devQty, { n: idx + 1 })} value={l.qty} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, qty: Math.max(1, Math.round(Number(e.target.value) || 1)) } : x)))} /><span className="unit">{b.unitPcs}</span></div>
                          <div className="input-group"><input className="input" type="number" min={0} max={24} step="0.5" inputMode="decimal" aria-label={fmt(b.devHours, { n: idx + 1 })} placeholder="0" value={l.hoursPerDay ?? ""} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, hoursPerDay: numVal(e.target.value) } : x)))} /><span className="unit">{b.unitH}</span></div>
                          <button type="button" className="icon-btn" aria-label={fmt(b.devDelete, { n: idx + 1 })} onClick={() => set("loads", input.loads.filter((x) => x.id !== l.id))}><Icon name="trash" /></button>
                        </div>
                      ))}
                    </div>
                    {input.loads.length === 0 && <p className="muted" style={{ fontSize: ".9rem" }}>{b.noDevices}</p>}
                    <div className="row">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => set("loads", [...input.loads, newLoad()])}><Icon name="plus" /> {b.addDevice}</button>
                    </div>
                    <div className="stack-sm">
                      <span className="label" style={{ fontSize: ".8rem", color: "var(--text-mute)" }}>{b.presetsLabel}</span>
                      <div className="presets">{PRESET_VALUES.map((p, i) => <button type="button" key={i} className="preset" onClick={() => set("loads", [...input.loads, newLoad({ ...p, name: b.presets[i] })])}>+ {b.presets[i]}</button>)}</div>
                    </div>
                  </div>
                ) : (
                  <div className="form-grid">
                    <Field id="directPowerW" label={b.contPower} hint={b.contPowerHint}>
                      <div className="input-group"><input id="directPowerW" type="number" min={0} className="input" value={input.directPowerW ?? ""} onChange={(e) => set("directPowerW", numVal(e.target.value))} /><span className="unit">W</span></div>
                    </Field>
                    <Field id="directEnergyWh" label={b.dailyEnergy} hint={b.dailyEnergyHint}>
                      <div className="input-group"><input id="directEnergyWh" type="number" min={0} className="input" value={input.directEnergyWh ?? ""} onChange={(e) => set("directEnergyWh", numVal(e.target.value))} /><span className="unit">Wh</span></div>
                    </Field>
                  </div>
                )}
                <div className="form-grid">
                  <Field id="peakPowerW" className={attn("peakPowerW")} label={b.peak} hint={b.peakHint}>
                    <div className="input-group"><input id="peakPowerW" type="number" min={0} className="input" aria-invalid={inv("peakPowerW")} value={input.peakPowerW ?? ""} onChange={(e) => set("peakPowerW", numVal(e.target.value))} /><span className="unit">W</span></div>
                  </Field>
                  <div className="field">
                    <span className="label" id="ac-label">{b.acQuestion}</span>
                    <div className="segmented" role="group" aria-labelledby="ac-label">
                      {([["yes", b.yes], ["no", b.no], ["unknown", b.unknown]] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={input.acLoads === v} onClick={() => set("acLoads", v)}>{l}</button>)}
                    </div>
                  </div>
                </div>
                {(loads.continuousW || loads.dailyWh) && (
                  <div className="load-total" aria-live="polite">
                    {loads.continuousW ? <span>{b.totCont} <b>{fmtW(loads.continuousW, locale)}</b></span> : null}
                    {loads.peakW ? <span>{b.totPeak} {loads.peakEstimated ? b.estimated : ""} <b>{fmtW(loads.peakW, locale)}</b></span> : null}
                    {loads.dailyWh ? <span>{b.totDaily} <b>{fmtWh(loads.dailyWh, locale)}</b></span> : null}
                  </div>
                )}
                {flags("peakPowerW").length > 0 && <Flag field="peakPowerW" />}
                {stepNav(1, <NextBtn label={b.next} onClick={() => go(3)} />)}
              </StepShell>
            )}

            {step === 3 && (
              <StepShell title={b.s3Title} lead={b.s3Lead}>
                <div className="field">
                  <span className="label" id="volt-label">{b.voltage}</span>
                  <Flag field="voltage" />
                  <div className="segmented" role="group" aria-labelledby="volt-label">
                    {([["unknown", b.unknown], ["12", "12 V"], ["24", "24 V"], ["36", "36 V"], ["48", "48 V"], ["hv", b.hv], ["other", b.other]] as [VoltageChoice, string][]).map(([v, l]) => (
                      <button type="button" key={v} aria-pressed={input.voltage === v} onClick={() => set("voltage", v)}>{l}</button>
                    ))}
                  </div>
                </div>
                {input.voltage === "other" && (
                  <Field id="customVoltage" label={b.targetVoltage}>
                    <div className="input-group" style={{ maxWidth: 240 }}><input id="customVoltage" type="number" min={1} className="input" value={input.customVoltage ?? ""} onChange={(e) => set("customVoltage", numVal(e.target.value))} /><span className="unit">V</span></div>
                  </Field>
                )}
                <Flag field="runtimeHours" />
                <div className={`form-grid ${attn("runtimeHours")}`}>
                  <Field id="runtimeHours" label={b.runtime} hint={b.runtimeHint}>
                    <div className="input-group"><input id="runtimeHours" type="number" min={0} step="0.5" className="input" aria-invalid={inv("runtimeHours")} aria-describedby={flags("runtimeHours").length ? "flag-runtimeHours" : undefined} value={input.runtimeHours ?? ""} onChange={(e) => set("runtimeHours", numVal(e.target.value))} /><span className="unit">{b.unitHours}</span></div>
                  </Field>
                  <Field id="autonomyDays" label={b.autonomy} hint={b.autonomyHint}>
                    <div className="input-group"><input id="autonomyDays" type="number" min={0} step="0.5" className="input" value={input.autonomyDays ?? ""} onChange={(e) => set("autonomyDays", numVal(e.target.value))} /><span className="unit">{b.unitDays}</span></div>
                  </Field>
                </div>
                <div className="field">
                  <span className="label">{b.sources} <span className="muted" style={{ fontWeight: 400 }}>{b.multi}</span></span>
                  <Flag field="chargeSources" />
                  <div className={`choice-grid ${attn("chargeSources")}`}>
                    {SOURCES.map((c) => {
                      const on = input.chargeSources.includes(c);
                      return (
                        <button type="button" key={c} className="choice" aria-pressed={on} onClick={() => set("chargeSources", on ? input.chargeSources.filter((x) => x !== c) : [...input.chargeSources, c])}>
                          <Icon name={sourceIcons[c]} /><strong>{E.charge[c]}</strong>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {stepNav(2, <NextBtn label={b.next} onClick={() => go(4)} />)}
              </StepShell>
            )}

            {step === 4 && (
              <StepShell title={b.s4Title} lead={b.s4Lead}>
                <Flag field="environment" />
                <div className={`choice-grid ${attn("environment")}`} role="radiogroup" aria-label={b.envAria}>
                  {ENVIRONMENTS.map((e) => (
                    <button type="button" key={e} role="radio" aria-checked={input.environment === e} className="choice" onClick={() => set("environment", e)}>
                      <Icon name={envIcons[e]} /><strong>{E.env[e]}</strong>
                    </button>
                  ))}
                </div>
                <Flag field="temp" />
                <div className={`form-grid ${attn("temp")}`}>
                  <Field id="tempMin" label={b.tempMin}>
                    <div className="input-group"><input id="tempMin" type="number" className="input" aria-invalid={inv("temp")} aria-describedby={flags("temp").length ? "flag-temp" : undefined} value={input.tempMin ?? ""} onChange={(e) => set("tempMin", numVal(e.target.value))} /><span className="unit">°C</span></div>
                  </Field>
                  <Field id="tempMax" label={b.tempMax}>
                    <div className="input-group"><input id="tempMax" type="number" className="input" aria-invalid={inv("temp")} aria-describedby={flags("temp").length ? "flag-temp" : undefined} value={input.tempMax ?? ""} onChange={(e) => set("tempMax", numVal(e.target.value))} /><span className="unit">°C</span></div>
                  </Field>
                </div>
                <div className="stack-sm">
                  <label className="check" htmlFor="vibration"><input id="vibration" type="checkbox" checked={input.vibration} onChange={(e) => set("vibration", e.target.checked)} /><span>{b.vibration}</span></label>
                  <label className="check" htmlFor="weightCritical"><input id="weightCritical" type="checkbox" checked={input.weightCritical} onChange={(e) => set("weightCritical", e.target.checked)} /><span>{b.weight}</span></label>
                </div>
                <Field id="spaceNote" label={b.space} hint={b.spaceHint}>
                  <input id="spaceNote" className="input" value={input.spaceNote} onChange={(e) => set("spaceNote", e.target.value)} />
                </Field>
                {stepNav(3, <button type="button" className="btn btn--primary btn--lg" onClick={() => go(5)}>{b.checkInfo} <Icon name="arrowRight" /></button>)}
              </StepShell>
            )}

            {step === 5 && (
              <StepShell title={b.s5Title} lead={b.s5Lead}>
                {review.state === "loading" && <div className="stack">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 64 }} />)}</div>}
                {review.state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{review.error} <button type="button" className="accent" onClick={runReview}>{m.common.tryAgain}</button></span></div>}
                {review.state === "done" && review.data && (
                  <div className="stack">
                    {review.data.issues.length === 0 && <div className="notice"><Icon name="check" /><span><strong>{b.allGood}</strong></span></div>}
                    {review.data.issues.map((i) => (
                      <div key={i.id} className={`issue issue--${i.level}`}>
                        <Icon name={i.level === "conflict" ? "alert" : i.level === "warning" ? "thermo" : i.level === "review" ? "shield" : "info"} />
                        <div className="stack-sm" style={{ flex: 1 }}>
                          {i.question && <p className="q">{i.question}</p>}
                          <p className="muted">{i.message}</p>
                        </div>
                        {i.field && FIELD_STEP[i.field] !== undefined && <button type="button" className="btn btn--ghost btn--sm" onClick={() => editField(i.field as string)} aria-label={fmt(b.editAria, { q: i.question ?? i.message })}>{b.edit}</button>}
                      </div>
                    ))}
                  </div>
                )}
                <Nav>
                  <BackBtn label={b.back} onClick={() => go(4)} />
                  <button type="button" className="btn btn--primary btn--lg" onClick={() => go(6)} disabled={review.state !== "done"}>
                    {blocking.length ? b.seeAnyway : b.seeResult} <Icon name="arrowRight" />
                  </button>
                </Nav>
              </StepShell>
            )}

            {step === 6 && (
              review.state === "done" && review.data
                ? <ResultView report={review.data.customer} input={input} interpretMode={interpret.mode} onEdit={() => go(5)} onReset={resetAll} />
                : <div className="stack">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 90 }} />)}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StepShell({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="stack-lg">
      <div className="stack-sm">
        <h2 className="h3" tabIndex={-1} style={{ outline: "none", fontSize: "clamp(1.3rem, 2.2vw, 1.7rem)" }}>{title}</h2>
        {lead && <p className="muted">{lead}</p>}
      </div>
      {children}
    </div>
  );
}
const Nav = ({ children }: { children: ReactNode }) => <div className="builder-nav">{children}</div>;
const BackBtn = ({ onClick, label }: { onClick: () => void; label: string }) => <button type="button" className="btn btn--quiet" onClick={onClick}><Icon name="arrowLeft" /> {label}</button>;
const NextBtn = ({ onClick, label }: { onClick: () => void; label: string }) => <button type="button" className="btn btn--primary btn--lg" onClick={onClick}>{label} <Icon name="arrowRight" /></button>;

