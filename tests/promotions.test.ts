import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluatePromo } from "../src/lib/services/promotions";
import type { PromotionRule } from "../src/content/promotions";
import { promotions } from "../src/content/promotions";

// Yalnızca test için kurgusal kural — uygulamaya eklenmez
const rules: PromotionRule[] = [{ code: "TEST10", description: "Test %10", type: "percent", value: 10, validFrom: "2026-01-01", validUntil: "2026-12-31", minSubtotal: 1000, maxRedemptions: 2, active: true }];

test("onaylı kural yokken hiçbir kod kabul edilmez", () => {
  assert.equal(promotions.length, 0);
  const r = evaluatePromo(promotions, "HERHANGI", 5000);
  assert.equal(r.ok, false);
});

test("indirim sunucudaki ara toplamdan hesaplanır", () => {
  const r = evaluatePromo(rules, " test10 ", 2500, { now: new Date("2026-06-01T12:00:00") });
  assert.deepEqual(r, { ok: true, code: "TEST10", discount: 250, label: "Test %10" });
});

test("süre, alt limit ve kullanım sınırı uygulanır", () => {
  const now = new Date("2026-06-01T12:00:00");
  assert.equal(evaluatePromo(rules, "TEST10", 2500, { now: new Date("2027-01-02T00:00:00") }).ok, false);
  assert.equal(evaluatePromo(rules, "TEST10", 500, { now }).ok, false);
  assert.equal(evaluatePromo(rules, "TEST10", 2500, { now, redemptions: () => 2 }).ok, false);
  assert.equal(evaluatePromo(rules, "YOK", 2500, { now }).ok, false);
  assert.equal(evaluatePromo(rules, "<script>", 2500, { now }).ok, false);
});
