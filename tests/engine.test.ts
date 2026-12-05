import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeProject, emptyInput, inverterContext } from "../src/lib/sizing/engine";
import type { ProjectInput } from "../src/lib/sizing/types";

const base = (p: Partial<ProjectInput>): ProjectInput => ({
  ...emptyInput(), useCase: "ess", tempMin: 10, tempMax: 30, environment: "indoor", chargeSources: ["grid"], ...p,
});

test("nominal kapasite kullanılabilir enerji / DoD aralığı ile hesaplanır, %95 evrensel değer kullanılmaz", () => {
  // 1000 W × 5 sa = 5000 Wh, AC yok → η = 0.96 × 0.98
  const r = analyzeProject(base({ loadMode: "direct", directPowerW: 1000, runtimeHours: 5, acLoads: "no" }));
  const usable = 5000 / (0.96 * 0.98);
  const calc = r.company.calculations;
  assert.equal(calc.find((c) => c.label.startsWith("Kullanılabilir enerji ihtiyacı"))?.value, "5,4 kWh"); // 5314 → 5,4
  assert.ok(Math.abs(usable - 5314.6) < 1);
  assert.equal(r.customer.recommended.capacityRange, "6 kWh – 6,7 kWh"); // 5314/0.9=5905 → 6,0 ; /0.8=6643 → 6,7
  assert.ok(!JSON.stringify(r.customer).includes("%95"), "müşteri raporunda %95 yer almamalı");
  assert.ok(r.customer.assumptionSources.some((a) => a.label.includes("DoD") && a.value === "%80 – %90"));
});

test("inverter yalnızca anlamlı mimarilerde gösterilir", () => {
  const mm = analyzeProject(base({ useCase: "micromobility", voltage: "48", loadMode: "direct", directPowerW: 500, runtimeHours: 2 }));
  assert.equal(inverterContext({ acLoads: "unknown", useCase: "micromobility" }), "none");
  assert.equal(mm.customer.recommended.inverter, null);
  assert.ok(!mm.customer.recommended.equipment.some((e) => e.name.startsWith("İnverter")));
  assert.ok(!mm.issues.some((i) => i.id === "inverter-power"));
  assert.ok(!mm.company.components.some((c) => c.item === "İnverter"));

  const ind = analyzeProject(base({ useCase: "industrial", acLoads: "unknown", loadMode: "direct", directEnergyWh: 4000 }));
  assert.equal(ind.customer.recommended.inverter, null);

  const ess = analyzeProject(base({ acLoads: "yes", loadMode: "direct", directPowerW: 2000, runtimeHours: 4 }));
  assert.ok(ess.customer.recommended.inverter);
  assert.equal(ess.customer.recommended.inverter?.basis, "estimated"); // tepe verilmedi → tahmin etiketli
  assert.match(ess.customer.recommended.inverter!.detail, /TAHMİN/);
});

test("günlük enerjiden inverter gücü türetilmez", () => {
  const r = analyzeProject(base({ acLoads: "yes", loadMode: "direct", directEnergyWh: 6000 }));
  assert.equal(r.customer.recommended.inverter?.basis, "missing");
  const issue = r.issues.find((i) => i.id === "inverter-power");
  assert.equal(issue?.level, "missing");
  const invComp = r.company.components.find((c) => c.item === "İnverter");
  assert.equal(invComp?.status, "veri yok");
  assert.match(invComp!.requirement, /türetilmedi/);
});

test("kullanıcı tepe gücünü verirse inverter tahmin değil, kullanıcı değeri temel alınır", () => {
  const r = analyzeProject(base({ acLoads: "yes", loadMode: "direct", directPowerW: 1500, peakPowerW: 3000, runtimeHours: 3 }));
  assert.equal(r.customer.recommended.inverter?.basis, "user");
  assert.equal(r.customer.recommended.inverter?.label, "Sürekli ≥ 1,9 kW");
});

test("eksik bilgi düzeltilince engelleyici sorun kalmaz", () => {
  const broken = base({ useCase: "", tempMin: null, tempMax: null, loadMode: "direct", directPowerW: 800, runtimeHours: 6, acLoads: "no" });
  const before = analyzeProject(broken).issues.filter((i) => i.level === "missing" || i.level === "conflict");
  assert.deepEqual(before.map((i) => i.id).sort(), ["temp", "usecase"]);
  const fixed = analyzeProject({ ...broken, useCase: "ess", tempMin: 5, tempMax: 35 });
  assert.equal(fixed.issues.filter((i) => i.level === "missing" || i.level === "conflict").length, 0);
  assert.equal(fixed.customer.confidence, "yüksek");
});
