"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { Field, Honeypot } from "@/components/Field";
import { postJson } from "@/lib/client/api";
import { emptyInput, summarizeLoads, useCaseLabels, environmentLabels, chargeSourceLabels, fmtWh } from "@/lib/sizing/common";
import type { ChargeSource, CustomerReport, Environment, Issue, LoadItem, ProjectInput, UseCase, VoltageChoice } from "@/lib/sizing/types";

const STEPS: { key: string; title: string; hint: string }[] = [
  { key: "need", title: "İhtiyacınız", hint: "Kendi cümlelerinizle" },
  { key: "usecase", title: "Kullanım alanı", hint: "Uygulama ve adet" },
  { key: "loads", title: "Yükler ve güç", hint: "Cihazlar, güç, tepe" },
  { key: "electrical", title: "Gerilim ve süre", hint: "Çalışma, şarj" },
  { key: "env", title: "Çevre koşulları", hint: "Sıcaklık, ortam" },
  { key: "review", title: "Kontrol", hint: "Eksik / çelişkili" },
  { key: "result", title: "Ön değerlendirme", hint: "Sonuç ve teklif" },
];

const FIELD_STEP: Record<string, number> = { useCase: 1, loads: 2, peakPowerW: 2, runtimeHours: 3, voltage: 3, chargeSources: 3, temp: 4, environment: 4 };
/** Hangi girdi değişince hangi sorun alanı "düzeltildi" sayılır */
const FIELD_OF: Partial<Record<keyof ProjectInput, string>> = {
  useCase: "useCase", loads: "loads", loadMode: "loads", directPowerW: "loads", directEnergyWh: "loads", acLoads: "loads",
  peakPowerW: "peakPowerW", voltage: "voltage", customVoltage: "voltage", runtimeHours: "runtimeHours", autonomyDays: "runtimeHours",
  chargeSources: "chargeSources", tempMin: "temp", tempMax: "temp", environment: "environment",
};
const isBlocking = (i: Issue) => i.level === "missing" || i.level === "conflict";

const useCaseIcons: Record<UseCase, IconName> = { ess: "storage", solar: "sun", "mobile-living": "car", marine: "wave", micromobility: "mobility", industrial: "factory", defense: "shield", other: "sparkle" };
const useCaseHints: Record<UseCase, string> = {
  ess: "Ev / işyeri yedek güç, depolama", solar: "Panel ile şarj edilen sistemler", "mobile-living": "Karavan, kamp, van", marine: "Tekne ve yat sistemleri",
  micromobility: "Scooter, e-bisiklet, hafif araç", industrial: "Robot, AGV, ekipman", defense: "Saha ve platform sistemleri", other: "Listede olmayan uygulamalar",
};
const envIcons: Record<Environment, IconName> = { indoor: "home", outdoor: "sun", vehicle: "car", marine: "wave", field: "shield" };
const sourceIcons: Record<ChargeSource, IconName> = { grid: "plug", solar: "sun", generator: "bolt", vehicle: "car", other: "sparkle" };

const PRESETS: Omit<LoadItem, "id">[] = [
  { name: "LED aydınlatma", watts: 10, qty: 6, hoursPerDay: 5 },
  { name: "Kompresörlü buzdolabı (ortalama)", watts: 50, qty: 1, hoursPerDay: 24 },
  { name: "Dizüstü bilgisayar", watts: 65, qty: 1, hoursPerDay: 4 },
  { name: "Modem / router", watts: 12, qty: 1, hoursPerDay: 24 },
  { name: "Su pompası", watts: 400, qty: 1, hoursPerDay: 0.5 },
  { name: "Televizyon", watts: 100, qty: 1, hoursPerDay: 3 },
  { name: "Elektrik motoru / tahrik", watts: 800, qty: 1, hoursPerDay: 2 },
];

const EXAMPLES = [
  "Karavanımda buzdolabı, aydınlatma ve bir dizüstü bilgisayarı 2 gün şebekesiz çalıştırmak istiyorum. Güneş panelim var, kışın -10 derece olabiliyor.",
  "Depomuzdaki 24V AGV araçlar için 8 saatlik vardiya boyunca çalışacak batarya arıyoruz. Ortam 5 ile 35 derece arası, titreşim var.",
  "Evde elektrik kesintilerinde 1,5 kW yükü 4 saat besleyecek, şebekeden şarj olan bir yedek güç sistemi istiyorum.",
];

const DRAFT_KEY = "ee_builder_draft_v1";
let uid = 0;
const newLoad = (p?: Partial<LoadItem>): LoadItem => ({ id: `l${Date.now().toString(36)}${uid++}`, name: "", watts: null, qty: 1, hoursPerDay: null, ...p });
const numVal = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

interface ReviewData { issues: Issue[]; customer: CustomerReport }

export function ProjectBuilder({ initialUseCase }: { initialUseCase?: string }) {
  const [input, setInput] = useState<ProjectInput>(() => {
    const base = emptyInput();
    if (initialUseCase && initialUseCase in useCaseLabels) base.useCase = initialUseCase as UseCase;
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
    if (input.description.trim().length < 10) { setInterpret({ state: "error", error: "Lütfen ihtiyacınızı en az bir cümleyle anlatın." }); return; }
    setInterpret({ state: "loading" });
    const r = await postJson<{ mode: "ai" | "rules"; patch: Partial<ProjectInput>; found: string[] }>("/api/projects/interpret", { text: input.description });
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
    const key = JSON.stringify(input);
    if (key === lastAnalyzed.current && reviewRef.current) {
      setReview({ state: "done", data: reviewRef.current });
      return reviewRef.current;
    }
    setReview((r) => ({ ...r, state: "loading" }));
    const r = await postJson<ReviewData>("/api/projects/analyze", { input });
    if (r.ok && r.data) {
      lastAnalyzed.current = key;
      reviewRef.current = r.data;
      setReview({ state: "done", data: r.data });
      setTouched(new Set());
      return r.data;
    }
    setReview({ state: "error", error: r.error });
    return null;
  }, [input]);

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
        <div>{list.map((i) => <p key={i.id}><strong>{i.question ?? "Bu bilgi eksik."}</strong> <span>{i.message}</span></p>)}</div>
      </div>
    );
  };
  const attn = (field: string) => (flags(field).length ? "attn" : "");
  const inv = (field: string) => (flags(field).length ? true : undefined);

  /** Adım alt gezinmesi: düzeltme modunda yalnızca kaydet / kontrole dön */
  const stepNav = (back: number, next: ReactNode) => fix ? (
    <Nav>
      <button type="button" className="btn btn--quiet" onClick={() => { setFix(null); go(5); }}><Icon name="arrowLeft" /> Değiştirmeden kontrole dön</button>
      <button type="button" className="btn btn--primary btn--lg" onClick={finishFix} disabled={review.state === "loading"}>
        {review.state === "loading" ? <><span className="spinner" /> Kontrol ediliyor…</> : <>Kaydet ve sonuca geç <Icon name="arrowRight" /></>}
      </button>
    </Nav>
  ) : (
    <Nav><BackBtn onClick={() => go(back)} />{next}</Nav>
  );

  const resetAll = () => {
    setInput(emptyInput()); setStep(0); setMaxStep(0); setInterpret({ state: "idle" }); setReview({ state: "idle" }); setRestored(false);
    setFix(null); setTouched(new Set()); lastAnalyzed.current = ""; reviewRef.current = null;
    try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* yok say */ }
  };

  const blocking = review.data?.issues.filter(isBlocking) ?? [];

  return (
    <div className="builder">
      <nav aria-label="Proje adımları" className="builder-side">
        <ol className="builder-steps">
          {STEPS.map((s, i) => (
            <li key={s.key}>
              <button type="button" className={i < step ? "done" : ""} aria-current={i === step ? "step" : undefined} disabled={fix ? i !== step : i > maxStep} onClick={() => go(i)}>
                <span className="num">{i < step ? <Icon name="check" /> : i + 1}</span>
                <span>{s.title}<small>{s.hint}</small></span>
              </button>
            </li>
          ))}
        </ol>
        {maxStep > 0 && !fix && <button type="button" className="btn btn--quiet btn--sm" style={{ marginTop: 12 }} onClick={resetAll}><Icon name="trash" /> Baştan başla</button>}
      </nav>

      <div>
        <div className="builder-progress" aria-hidden="true"><i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
        <p className="mono" style={{ fontSize: ".72rem", color: "var(--text-mute)", letterSpacing: ".14em", marginBottom: 12 }}>ADIM {step + 1} / {STEPS.length}</p>
        <div className="builder-panel" ref={panelRef}>
          <div key={step} className={`step-anim ${dir === "back" ? "back" : ""}`}>
            {fix && fix.step === step && (
              <div className="notice notice--amber" style={{ marginBottom: 20 }} role="status">
                <Icon name="wrench" />
                <span><strong>Yalnızca bu adımı düzenliyorsunuz.</strong> Diğer cevaplarınız korunuyor. Kaydettiğinizde tamamlanmış adımlar yeniden gösterilmeden sonuca geçilir; eksik kalan bir şey varsa kontrol ekranında belirtilir.</span>
              </div>
            )}
            {restored && step < 5 && !fix && (
              <div className="notice notice--plain" style={{ marginBottom: 20 }}><Icon name="info" /><span>Önceki taslağınız geri yüklendi. <button type="button" className="accent" style={{ textDecoration: "underline" }} onClick={resetAll}>Yeni proje başlat</button></span></div>
            )}

            {step === 0 && (
              <StepShell title="Projenizi kendi cümlelerinizle anlatın" lead="Ne beslemek istediğinizi, ne kadar süre çalışması gerektiğini ve nerede kullanılacağını yazın. Metinden anlaşılan bilgiler sonraki adımlara otomatik aktarılır; hepsini sonra düzenleyebilirsiniz.">
                <Field id="description" label="İhtiyacınız" hint={`${input.description.length} / 4000`}>
                  <textarea id="description" className="textarea" rows={7} maxLength={4000} placeholder="Örn. Teknemde buzdolabı ve navigasyon cihazlarını 3 gün çalıştıracak bir batarya sistemi istiyorum…" value={input.description} onChange={(e) => set("description", e.target.value)} />
                </Field>
                <div className="stack-sm">
                  <span className="label" style={{ fontSize: ".8rem", color: "var(--text-mute)" }}>Örnekler:</span>
                  <div className="presets">{EXAMPLES.map((ex, i) => <button type="button" key={i} className="preset" onClick={() => set("description", ex)}>Örnek {i + 1}</button>)}</div>
                </div>
                {interpret.state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{interpret.error}</span></div>}
                {interpret.state === "done" && (
                  <div className="notice" role="status">
                    <Icon name="sparkle" />
                    <div className="stack-sm">
                      <span><strong>{interpret.found?.length ? "Metinden şunlar anlaşıldı:" : "Metinde doğrudan sayısal bilgi bulunamadı."}</strong> <span className="muted" style={{ fontSize: ".8rem" }}>({interpret.mode === "ai" ? "yapay zekâ ile yorumlandı" : "kural tabanlı yorumlama"})</span></span>
                      {!!interpret.found?.length && <div className="found-list">{interpret.found.map((f) => <span key={f} className="badge badge--green">{f}</span>)}</div>}
                      <span className="muted" style={{ fontSize: ".82rem" }}>Sonraki adımlarda bu değerleri kontrol edip tamamlayabilirsiniz.</span>
                    </div>
                  </div>
                )}
                <Nav>
                  <button type="button" className="btn btn--quiet" onClick={() => go(1)}>Metin yazmadan devam et</button>
                  {interpret.state === "done" ? (
                    <button type="button" className="btn btn--primary btn--lg" onClick={() => go(1)}>Devam et <Icon name="arrowRight" /></button>
                  ) : (
                    <button type="button" className="btn btn--primary btn--lg" onClick={runInterpret} disabled={interpret.state === "loading"}>
                      {interpret.state === "loading" ? <><span className="spinner" /> Yorumlanıyor…</> : <><Icon name="sparkle" /> Metni yorumla</>}
                    </button>
                  )}
                </Nav>
              </StepShell>
            )}

            {step === 1 && (
              <StepShell title="Batarya hangi uygulamada kullanılacak?" lead="Kullanım alanı; kimya, gerilim ve güvenlik yaklaşımını doğrudan etkiler.">
                <Flag field="useCase" />
                <div className={`choice-grid ${attn("useCase")}`} role="radiogroup" aria-label="Kullanım alanı" aria-describedby={flags("useCase").length ? "flag-useCase" : undefined}>
                  {(Object.keys(useCaseLabels) as UseCase[]).map((u) => (
                    <button type="button" key={u} role="radio" aria-checked={input.useCase === u} className="choice" onClick={() => set("useCase", u)}>
                      <Icon name={useCaseIcons[u]} /><strong>{useCaseLabels[u]}</strong><span>{useCaseHints[u]}</span>
                    </button>
                  ))}
                </div>
                <div className="form-grid">
                  <Field id="units" label="Kaç adet sistem?" hint="Aynı sistemden birden fazla gerekiyorsa">
                    <input id="units" type="number" min={1} className="input" value={input.units} onChange={(e) => set("units", Math.max(1, Math.round(Number(e.target.value) || 1)))} />
                  </Field>
                  <Field id="timeline" label="Hedef zaman (isteğe bağlı)">
                    <select id="timeline" className="select" value={input.timeline} onChange={(e) => set("timeline", e.target.value)}>
                      <option value="">Belirtilmedi</option><option>1 ay içinde</option><option>1–3 ay</option><option>3–6 ay</option><option>Araştırma aşamasında</option>
                    </select>
                  </Field>
                </div>
                {stepNav(0, <NextBtn onClick={() => go(2)} />)}
              </StepShell>
            )}

            {step === 2 && (
              <StepShell title="Hangi yükleri besleyeceksiniz?" lead="Cihaz listesi en doğru sonucu verir. Değerleri bilmiyorsanız toplam güç ve günlük enerjiyi doğrudan girebilirsiniz.">
                <Flag field="loads" />
                <div className="segmented" role="group" aria-label="Giriş yöntemi">
                  <button type="button" aria-pressed={input.loadMode === "list"} onClick={() => set("loadMode", "list")}>Cihaz listesi</button>
                  <button type="button" aria-pressed={input.loadMode === "direct"} onClick={() => set("loadMode", "direct")}>Toplam değer</button>
                </div>
                {input.loadMode === "list" ? (
                  <div className="stack">
                    <div className="load-table">
                      <div className="load-row head"><span>Cihaz</span><span>Güç (W)</span><span>Adet</span><span>Saat / gün</span><span /></div>
                      {input.loads.map((l, idx) => (
                        <div className="load-row" key={l.id}>
                          <input className="input" aria-label={`${idx + 1}. cihaz adı`} placeholder="Cihaz adı" value={l.name} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, name: e.target.value } : x)))} />
                          <div className="input-group"><input className="input" type="number" min={0} inputMode="decimal" aria-label={`${idx + 1}. cihaz gücü (W)`} placeholder="0" value={l.watts ?? ""} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, watts: numVal(e.target.value) } : x)))} /><span className="unit">W</span></div>
                          <div className="input-group"><input className="input" type="number" min={1} aria-label={`${idx + 1}. cihaz adedi`} value={l.qty} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, qty: Math.max(1, Math.round(Number(e.target.value) || 1)) } : x)))} /><span className="unit">adet</span></div>
                          <div className="input-group"><input className="input" type="number" min={0} max={24} step="0.5" inputMode="decimal" aria-label={`${idx + 1}. cihaz günlük çalışma saati`} placeholder="0" value={l.hoursPerDay ?? ""} onChange={(e) => set("loads", input.loads.map((x) => (x.id === l.id ? { ...x, hoursPerDay: numVal(e.target.value) } : x)))} /><span className="unit">sa</span></div>
                          <button type="button" className="icon-btn" aria-label={`${idx + 1}. cihazı sil`} onClick={() => set("loads", input.loads.filter((x) => x.id !== l.id))}><Icon name="trash" /></button>
                        </div>
                      ))}
                    </div>
                    {input.loads.length === 0 && <p className="muted" style={{ fontSize: ".9rem" }}>Henüz cihaz eklenmedi. Aşağıdaki hazır örneklerden başlayabilir veya boş satır ekleyebilirsiniz.</p>}
                    <div className="row">
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => set("loads", [...input.loads, newLoad()])}><Icon name="plus" /> Cihaz ekle</button>
                    </div>
                    <div className="stack-sm">
                      <span className="label" style={{ fontSize: ".8rem", color: "var(--text-mute)" }}>Hazır örnekler (tipik değerlerdir, düzenleyebilirsiniz):</span>
                      <div className="presets">{PRESETS.map((p) => <button type="button" key={p.name} className="preset" onClick={() => set("loads", [...input.loads, newLoad(p)])}>+ {p.name}</button>)}</div>
                    </div>
                  </div>
                ) : (
                  <div className="form-grid">
                    <Field id="directPowerW" label="Sürekli güç ihtiyacı" hint="Aynı anda çalışan yüklerin toplamı">
                      <div className="input-group"><input id="directPowerW" type="number" min={0} className="input" value={input.directPowerW ?? ""} onChange={(e) => set("directPowerW", numVal(e.target.value))} /><span className="unit">W</span></div>
                    </Field>
                    <Field id="directEnergyWh" label="Günlük enerji tüketimi" hint="Bilmiyorsanız boş bırakın">
                      <div className="input-group"><input id="directEnergyWh" type="number" min={0} className="input" value={input.directEnergyWh ?? ""} onChange={(e) => set("directEnergyWh", numVal(e.target.value))} /><span className="unit">Wh</span></div>
                    </Field>
                  </div>
                )}
                <div className="form-grid">
                  <Field id="peakPowerW" className={attn("peakPowerW")} label="Tepe / kalkış gücü (isteğe bağlı)" hint="Motor, kompresör, pompa gibi yüklerin ilk anda çektiği güç">
                    <div className="input-group"><input id="peakPowerW" type="number" min={0} className="input" aria-invalid={inv("peakPowerW")} value={input.peakPowerW ?? ""} onChange={(e) => set("peakPowerW", numVal(e.target.value))} /><span className="unit">W</span></div>
                  </Field>
                  <div className="field">
                    <span className="label" id="ac-label">230 V (AC) cihaz besleyecek misiniz?</span>
                    <div className="segmented" role="group" aria-labelledby="ac-label">
                      {([["yes", "Evet"], ["no", "Hayır"], ["unknown", "Bilmiyorum"]] as const).map(([v, l]) => <button type="button" key={v} aria-pressed={input.acLoads === v} onClick={() => set("acLoads", v)}>{l}</button>)}
                    </div>
                  </div>
                </div>
                {(loads.continuousW || loads.dailyWh) && (
                  <div className="load-total" aria-live="polite">
                    {loads.continuousW ? <span>Sürekli güç <b>{Math.round(loads.continuousW).toLocaleString("tr-TR")} W</b></span> : null}
                    {loads.peakW ? <span>Tepe {loads.peakEstimated ? "(tahmini)" : ""} <b>{Math.round(loads.peakW).toLocaleString("tr-TR")} W</b></span> : null}
                    {loads.dailyWh ? <span>Günlük enerji <b>{fmtWh(loads.dailyWh)}</b></span> : null}
                  </div>
                )}
                {flags("peakPowerW").length > 0 && <Flag field="peakPowerW" />}
                {stepNav(1, <NextBtn onClick={() => go(3)} />)}
              </StepShell>
            )}

            {step === 3 && (
              <StepShell title="Gerilim, çalışma süresi ve şarj" lead="Sistem gerilimini biliyorsanız seçin; bilmiyorsanız güç ihtiyacınıza göre öneri yapılır.">
                <div className="field">
                  <span className="label" id="volt-label">Sistem gerilimi</span>
                  <Flag field="voltage" />
                  <div className="segmented" role="group" aria-labelledby="volt-label">
                    {([["unknown", "Bilmiyorum"], ["12", "12 V"], ["24", "24 V"], ["36", "36 V"], ["48", "48 V"], ["hv", "Yüksek gerilim"], ["other", "Diğer"]] as [VoltageChoice, string][]).map(([v, l]) => (
                      <button type="button" key={v} aria-pressed={input.voltage === v} onClick={() => set("voltage", v)}>{l}</button>
                    ))}
                  </div>
                </div>
                {input.voltage === "other" && (
                  <Field id="customVoltage" label="Hedef gerilim">
                    <div className="input-group" style={{ maxWidth: 240 }}><input id="customVoltage" type="number" min={1} className="input" value={input.customVoltage ?? ""} onChange={(e) => set("customVoltage", numVal(e.target.value))} /><span className="unit">V</span></div>
                  </Field>
                )}
                <Flag field="runtimeHours" />
                <div className={`form-grid ${attn("runtimeHours")}`}>
                  <Field id="runtimeHours" label="Şarjsız kesintisiz çalışma süresi" hint="Belirtilen yükte kaç saat çalışmalı?">
                    <div className="input-group"><input id="runtimeHours" type="number" min={0} step="0.5" className="input" aria-invalid={inv("runtimeHours")} aria-describedby={flags("runtimeHours").length ? "flag-runtimeHours" : undefined} value={input.runtimeHours ?? ""} onChange={(e) => set("runtimeHours", numVal(e.target.value))} /><span className="unit">saat</span></div>
                  </Field>
                  <Field id="autonomyDays" label="Şarjsız geçirilecek gün" hint="Günlük tüketim girdiyseniz">
                    <div className="input-group"><input id="autonomyDays" type="number" min={0} step="0.5" className="input" value={input.autonomyDays ?? ""} onChange={(e) => set("autonomyDays", numVal(e.target.value))} /><span className="unit">gün</span></div>
                  </Field>
                </div>
                <div className="field">
                  <span className="label">Şarj kaynakları <span className="muted" style={{ fontWeight: 400 }}>(birden fazla seçebilirsiniz)</span></span>
                  <Flag field="chargeSources" />
                  <div className={`choice-grid ${attn("chargeSources")}`}>
                    {(Object.keys(chargeSourceLabels) as ChargeSource[]).map((c) => {
                      const on = input.chargeSources.includes(c);
                      return (
                        <button type="button" key={c} className="choice" aria-pressed={on} onClick={() => set("chargeSources", on ? input.chargeSources.filter((x) => x !== c) : [...input.chargeSources, c])}>
                          <Icon name={sourceIcons[c]} /><strong>{chargeSourceLabels[c]}</strong>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {stepNav(2, <NextBtn onClick={() => go(4)} />)}
              </StepShell>
            )}

            {step === 4 && (
              <StepShell title="Çevre ve kullanım koşulları" lead="Sıcaklık ve ortam; kapasite payını, muhafazayı ve şarj yönetimini etkiler.">
                <Flag field="environment" />
                <div className={`choice-grid ${attn("environment")}`} role="radiogroup" aria-label="Kullanım ortamı">
                  {(Object.keys(environmentLabels) as Environment[]).map((e) => (
                    <button type="button" key={e} role="radio" aria-checked={input.environment === e} className="choice" onClick={() => set("environment", e)}>
                      <Icon name={envIcons[e]} /><strong>{environmentLabels[e]}</strong>
                    </button>
                  ))}
                </div>
                <Flag field="temp" />
                <div className={`form-grid ${attn("temp")}`}>
                  <Field id="tempMin" label="En düşük ortam sıcaklığı">
                    <div className="input-group"><input id="tempMin" type="number" className="input" aria-invalid={inv("temp")} aria-describedby={flags("temp").length ? "flag-temp" : undefined} value={input.tempMin ?? ""} onChange={(e) => set("tempMin", numVal(e.target.value))} /><span className="unit">°C</span></div>
                  </Field>
                  <Field id="tempMax" label="En yüksek ortam sıcaklığı">
                    <div className="input-group"><input id="tempMax" type="number" className="input" aria-invalid={inv("temp")} aria-describedby={flags("temp").length ? "flag-temp" : undefined} value={input.tempMax ?? ""} onChange={(e) => set("tempMax", numVal(e.target.value))} /><span className="unit">°C</span></div>
                  </Field>
                </div>
                <div className="stack-sm">
                  <label className="check" htmlFor="vibration"><input id="vibration" type="checkbox" checked={input.vibration} onChange={(e) => set("vibration", e.target.checked)} /><span>Titreşim veya darbe olan bir ortam</span></label>
                  <label className="check" htmlFor="weightCritical"><input id="weightCritical" type="checkbox" checked={input.weightCritical} onChange={(e) => set("weightCritical", e.target.checked)} /><span>Ağırlık ve hacim kritik</span></label>
                </div>
                <Field id="spaceNote" label="Alan / boyut kısıtı (isteğe bağlı)" hint="Örn. 40 × 30 × 25 cm'lik bölme">
                  <input id="spaceNote" className="input" value={input.spaceNote} onChange={(e) => set("spaceNote", e.target.value)} />
                </Field>
                {stepNav(3, <button type="button" className="btn btn--primary btn--lg" onClick={() => go(5)}>Bilgileri kontrol et <Icon name="arrowRight" /></button>)}
              </StepShell>
            )}

            {step === 5 && (
              <StepShell title="Bilgilerinizi kontrol edelim" lead="Eksik veya birbiriyle çelişen bilgiler aşağıda listelenir. Tamamlamanız sonucu daha doğru hâle getirir; dilerseniz bu hâliyle de devam edebilirsiniz.">
                {review.state === "loading" && <div className="stack">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 64 }} />)}</div>}
                {review.state === "error" && <div className="notice notice--red" role="alert"><Icon name="alert" /><span>{review.error} <button type="button" className="accent" onClick={runReview}>Tekrar dene</button></span></div>}
                {review.state === "done" && review.data && (
                  <div className="stack">
                    {review.data.issues.length === 0 && <div className="notice"><Icon name="check" /><span><strong>Harika — temel bilgiler eksiksiz görünüyor.</strong></span></div>}
                    {review.data.issues.map((i) => (
                      <div key={i.id} className={`issue issue--${i.level}`}>
                        <Icon name={i.level === "conflict" ? "alert" : i.level === "warning" ? "thermo" : i.level === "review" ? "shield" : "info"} />
                        <div className="stack-sm" style={{ flex: 1 }}>
                          {i.question && <p className="q">{i.question}</p>}
                          <p className="muted">{i.message}</p>
                        </div>
                        {i.field && FIELD_STEP[i.field] !== undefined && <button type="button" className="btn btn--ghost btn--sm" onClick={() => editField(i.field as string)} aria-label={`${i.question ?? i.message} — düzenle`}>Düzenle</button>}
                      </div>
                    ))}
                  </div>
                )}
                <Nav>
                  <BackBtn onClick={() => go(4)} />
                  <button type="button" className="btn btn--primary btn--lg" onClick={() => go(6)} disabled={review.state !== "done"}>
                    {blocking.length ? "Bu hâliyle sonucu gör" : "Ön değerlendirmeyi gör"} <Icon name="arrowRight" />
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
const BackBtn = ({ onClick }: { onClick: () => void }) => <button type="button" className="btn btn--quiet" onClick={onClick}><Icon name="arrowLeft" /> Geri</button>;
const NextBtn = ({ onClick }: { onClick: () => void }) => <button type="button" className="btn btn--primary btn--lg" onClick={onClick}>Devam et <Icon name="arrowRight" /></button>;

/* ── Sonuç ve teklif talebi ─────────────────────────────── */
function ResultView({ report: r, input, interpretMode, onEdit, onReset }: { report: CustomerReport; input: ProjectInput; interpretMode?: "ai" | "rules"; onEdit: () => void; onReset: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [contact, setContact] = useState({ name: "", company: "", email: "", phone: "", city: "", message: "", consent: false });
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [number, setNumber] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [copied, setCopied] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const level = r.confidence === "yüksek" ? 3 : r.confidence === "orta" ? 2 : 1;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (contact.name.trim().length < 2) errs.name = "Ad soyad giriniz.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact.email.trim())) errs.email = "Geçerli bir e-posta giriniz.";
    if (contact.phone && !/^[+()\d\s-]{7,20}$/.test(contact.phone.trim())) errs.phone = "Telefon numarası geçersiz görünüyor.";
    if (!contact.consent) errs.consent = "Devam etmek için aydınlatma metnini onaylayınız.";
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById(`q-${Object.keys(errs)[0]}`)?.focus(); return; }
    setState("loading");
    const res = await postJson<{ number: string; trackingCode: string }>("/api/projects/submit", { input, contact, interpretMode: interpretMode ?? "manual", website });
    if (res.ok && res.data) {
      setNumber(res.data.number); setTrackingCode(res.data.trackingCode); setState("done");
      try { sessionStorage.removeItem(DRAFT_KEY); } catch { /* yok say */ }
      return;
    }
    setState("error"); setMsg(res.error ?? ""); if (res.fieldErrors) setErrors(res.fieldErrors);
  }

  if (state === "done") {
    return (
      <div className="stack-lg" style={{ textAlign: "center", padding: "24px 0" }} role="status">
        <div className="success-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></div>
        <div className="stack">
          <h2 className="h2">Talebiniz alındı</h2>
          <p className="lead" style={{ margin: "0 auto" }}>Mühendislik ekibimiz ön değerlendirmenizi inceleyip {contact.email} adresi üzerinden sizinle iletişime geçecek.</p>
        </div>
        <div className="grid-2" style={{ textAlign: "left", maxWidth: 760, margin: "0 auto", width: "100%" }}>
          <div className="card card--pad stack-sm">
            <span className="eyebrow">Takip numarası</span>
            <div className="row" style={{ flexWrap: "nowrap", justifyContent: "space-between" }}>
              <strong className="mono" style={{ fontSize: "1.02rem", color: "var(--text-strong)", wordBreak: "break-all" }}>{trackingCode}</strong>
              <button type="button" className="icon-btn" aria-label="Takip numarasını kopyala" onClick={() => { navigator.clipboard?.writeText(trackingCode).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }).catch(() => undefined); }}><Icon name={copied ? "check" : "doc"} /></button>
            </div>
            <p className="muted" style={{ fontSize: ".84rem" }}>Projenizin aşamasını <Link href="/proje-takip" className="accent">proje takip</Link> sayfasından bu numarayla görebilirsiniz. Numarayı not edin ve kimseyle paylaşmayın; güvenlik nedeniyle tekrar gösterilmez.</p>
          </div>
          <div className="card card--pad stack-sm">
            <span className="eyebrow">Proje numarası</span>
            <strong className="mono" style={{ fontSize: "1.02rem", color: "var(--text-strong)" }}>{number}</strong>
            <p className="muted" style={{ fontSize: ".84rem" }}>Ekibimizle yazışırken bu numarayı kullanın.</p>
          </div>
        </div>
        <div className="row" style={{ justifyContent: "center" }}>
          <Link href="/urunler" className="btn btn--ghost">Ürünlere göz at</Link>
          <button type="button" className="btn btn--primary" onClick={onReset}>Yeni proje oluştur</button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="row row--between" style={{ alignItems: "flex-start" }}>
        <div className="stack-sm">
          <span className="badge badge--green"><span className="dot dot--pulse" /> Ön değerlendirme</span>
          <h2 className="h2" tabIndex={-1} style={{ outline: "none" }}>{r.useCaseLabel}</h2>
        </div>
        <div className="stack-sm" style={{ textAlign: "right" }}>
          <span className="mono" style={{ fontSize: ".7rem", letterSpacing: ".14em", color: "var(--text-mute)" }}>BİLGİ DÜZEYİ</span>
          <span className="confidence" aria-label={`Bilgi düzeyi: ${r.confidence}`}>{[1, 2, 3].map((n) => <i key={n} className={n <= level ? "on" : ""} />)}<span style={{ marginLeft: 8, fontSize: ".85rem", textTransform: "capitalize" }}>{r.confidence}</span></span>
        </div>
      </div>

      <div className="notice notice--amber"><Icon name="info" /><span>{r.disclaimer}</span></div>

      <div className="result-hero">
        <div className="result-tile"><small>Önerilen teknoloji</small><b>{r.recommended.technology}</b><p>Sistem gerilimi: <strong>{r.recommended.voltage}</strong></p></div>
        <div className="result-tile"><small>Kullanılabilir enerji ihtiyacı</small><b>{r.recommended.usableEnergy}</b><p>Kayıplar düşüldükten sonra bataryadan çekilmesi gereken enerji.</p></div>
        <div className="result-tile"><small>Nominal kapasite aralığı</small><b>{r.recommended.capacityRange}</b><p>{r.recommended.capacityNote}</p></div>
      </div>

      {r.recommended.inverter && (
        <div className="result-inverter">
          <span className="icon-badge"><Icon name="bolt" /></span>
          <div className="stack-sm">
            <div className="row">
              <strong style={{ color: "var(--text-strong)" }}>İnverter{r.recommended.inverter.required ? "" : " (gerekirse)"}: {r.recommended.inverter.label}</strong>
              {r.recommended.inverter.basis === "estimated" && <span className="badge badge--amber">Tahmin — doğrulanmalı</span>}
              {r.recommended.inverter.basis === "missing" && <span className="badge badge--blue">Güç bilgisi bekleniyor</span>}
              {r.recommended.inverter.basis === "user" && <span className="badge badge--green">Verdiğiniz güce göre</span>}
            </div>
            <p className="muted" style={{ fontSize: ".9rem" }}>{r.recommended.inverter.detail}</p>
          </div>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: "start" }}>
        <section className="stack">
          <h3 className="eyebrow">Proje özeti</h3>
          <ul className="ul-check">{r.summary.map((s) => <li key={s}><Icon name="chevronRight" /><span>{s}</span></li>)}</ul>
          <p className="muted" style={{ fontSize: ".9rem" }}>{r.recommended.powerNote}</p>
        </section>
        <section className="stack">
          <h3 className="eyebrow">Neden bu öneri?</h3>
          <ul className="ul-check">{r.rationale.map((s) => <li key={s}><Icon name="check" /><span>{s}</span></li>)}</ul>
        </section>
      </div>

      <section className="stack">
        <h3 className="eyebrow">Gerekli temel ekipman</h3>
        <div className="table-wrap">
          <table className="table table--compact">
            <thead><tr><th>Ekipman</th><th>Neden gerekli?</th></tr></thead>
            <tbody>{r.recommended.equipment.map((e) => <tr key={e.name}><td style={{ color: "var(--text-strong)", fontWeight: 600, whiteSpace: "nowrap" }}>{e.name}</td><td className="muted">{e.reason}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <div className="grid-2" style={{ alignItems: "start" }}>
        <section className="card card--pad stack">
          <h3 className="eyebrow">Temel varsayımlar</h3>
          <ul className="ul-check">{r.assumptions.map((s) => <li key={s}><Icon name="info" /><span>{s}</span></li>)}</ul>
        </section>
        <section className="card card--pad stack">
          <h3 className="eyebrow">Doğrulanması gerekenler</h3>
          <ul className="ul-check">{r.toVerify.map((s) => <li key={s}><Icon name="alert" style={{ color: "var(--amber)" }} /><span>{s}</span></li>)}</ul>
        </section>
      </div>

      {r.assumptionSources?.length > 0 && (
        <section className="stack">
          <h3 className="eyebrow">Hesapta kullanılan değerler ve kaynakları</h3>
          <div className="table-wrap">
            <table className="table table--compact">
              <thead><tr><th>Değer</th><th>Kullanılan</th><th>Durum</th><th>Kaynak / gerekçe</th></tr></thead>
              <tbody>{r.assumptionSources.map((a) => (
                <tr key={a.label}>
                  <td style={{ color: "var(--text-strong)" }}>{a.label}</td>
                  <td className="mono" style={{ whiteSpace: "nowrap" }}>{a.value}</td>
                  <td className="src-status"><span className={`badge ${a.status === "kaynaklı" ? "badge--green" : a.status === "türetilmiş" ? "badge--blue" : "badge--amber"}`}>{a.status}</span></td>
                  <td className="muted" style={{ fontSize: ".84rem" }}>{a.source}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      <div className="row no-print">
        <button type="button" className="btn btn--quiet btn--sm" onClick={onEdit}><Icon name="arrowLeft" /> Bilgileri düzenle</button>
        <button type="button" className="btn btn--quiet btn--sm" onClick={() => window.print()}><Icon name="printer" /> Yazdır / PDF</button>
      </div>

      <div className="cta-band no-print" style={{ gridTemplateColumns: "1fr" }}>
        {!showForm ? (
          <div className="row row--between">
            <div className="stack-sm">
              <h3 className="h3">Bu projeyi hayata geçirelim</h3>
              <p className="muted">Talebinizi iletin; mühendislerimiz değerlendirip teklif hazırlasın. Üyelik gerekmez.</p>
            </div>
            <button type="button" className="btn btn--primary btn--lg" onClick={() => { setShowForm(true); setTimeout(() => formRef.current?.querySelector("input")?.focus(), 50); }}>Teklif iste <Icon name="arrowRight" /></button>
          </div>
        ) : (
          <form ref={formRef} onSubmit={submit} noValidate className="form-grid" style={{ position: "relative" }}>
            <Honeypot value={website} onChange={setWebsite} />
            <div className="span-2 stack-sm"><h3 className="h3">Teklif talebi</h3><p className="muted" style={{ fontSize: ".9rem" }}>Proje bilgileriniz ön değerlendirmeyle birlikte ekibimize iletilir.</p></div>
            <Field id="q-name" label="Ad soyad" required error={errors.name}><input id="q-name" className="input" autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} aria-invalid={!!errors.name} /></Field>
            <Field id="q-company" label="Firma"><input id="q-company" className="input" autoComplete="organization" value={contact.company} onChange={(e) => setContact({ ...contact, company: e.target.value })} /></Field>
            <Field id="q-email" label="E-posta" required error={errors.email}><input id="q-email" type="email" className="input" autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} aria-invalid={!!errors.email} /></Field>
            <Field id="q-phone" label="Telefon" error={errors.phone}><input id="q-phone" type="tel" className="input" autoComplete="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} aria-invalid={!!errors.phone} /></Field>
            <Field id="q-city" label="Şehir / ülke"><input id="q-city" className="input" value={contact.city} onChange={(e) => setContact({ ...contact, city: e.target.value })} /></Field>
            <Field id="q-message" label="Eklemek istedikleriniz" className="span-2"><textarea id="q-message" className="textarea" rows={3} value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} /></Field>
            <div className="span-2 field">
              <label className="check" htmlFor="q-consent"><input id="q-consent" type="checkbox" checked={contact.consent} onChange={(e) => setContact({ ...contact, consent: e.target.checked })} aria-invalid={!!errors.consent} /><span><Link href="/yasal/kvkk-aydinlatma-metni" target="_blank">KVKK Aydınlatma Metni</Link>’ni okudum; teklif talebim kapsamında bilgilerimin işlenmesini kabul ediyorum.</span></label>
              {errors.consent && <span className="error" role="alert">{errors.consent}</span>}
            </div>
            {state === "error" && <div className="notice notice--red span-2" role="alert"><Icon name="alert" /><span>{msg}</span></div>}
            <div className="span-2 row">
              <button type="submit" className="btn btn--primary btn--lg" disabled={state === "loading"}>{state === "loading" ? <><span className="spinner" /> Gönderiliyor…</> : <>Talebi gönder <Icon name="arrowRight" /></>}</button>
              <button type="button" className="btn btn--quiet" onClick={() => setShowForm(false)}>Vazgeç</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
