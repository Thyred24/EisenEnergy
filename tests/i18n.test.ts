import { test } from "node:test";
import assert from "node:assert/strict";
import { localizePath, splitLocale, fmt, locales } from "../src/i18n/config";
import { getMessages } from "../src/i18n/messages";
import { serverMessages } from "../src/i18n/server-messages";
import { engineText } from "../src/lib/sizing/text";
import { analyzeProject } from "../src/lib/sizing/engine";
import { emptyInput } from "../src/lib/sizing/common";

test("dil öneki ekleme ve ayırma mevcut URL yapısını korur", () => {
  assert.equal(localizePath("/urunler", "tr"), "/urunler");
  assert.equal(localizePath("/urunler", "en"), "/en/urunler");
  assert.equal(localizePath("/", "de"), "/de");
  assert.equal(localizePath("/en/urunler", "de"), "/de/urunler");
  assert.equal(localizePath("/de/sss", "tr"), "/sss");
  assert.equal(localizePath("/api/contact", "en"), "/api/contact");
  assert.equal(localizePath("https://example.com", "en"), "https://example.com");
  assert.equal(localizePath("/siparis-tamamlandi?no=X", "en"), "/en/siparis-tamamlandi?no=X");
  assert.deepEqual(splitLocale("/en/urunler/x"), { locale: "en", path: "/urunler/x" });
  assert.deepEqual(splitLocale("/english"), { locale: "tr", path: "/english" });
  assert.deepEqual(splitLocale("/de"), { locale: "de", path: "/" });
  assert.equal(fmt("{n} ürün", { n: 3 }), "3 ürün");
});

/** Her dilde aynı anahtarlar, boş metin yok, aynı {yer tutucular} */
function shape(v: unknown, path: string, out: Map<string, string>) {
  if (typeof v === "string") { out.set(path, v); return; }
  if (Array.isArray(v)) { v.forEach((x, i) => shape(x, `${path}[${i}]`, out)); return; }
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) shape(x, path ? `${path}.${k}` : k, out);
}
const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(",");

test("tüm sözlükler üç dilde eksiksiz ve yer tutucuları uyumlu", () => {
  const sources = { client: (l: (typeof locales)[number]) => getMessages(l), server: (l: (typeof locales)[number]) => serverMessages(l), engine: (l: (typeof locales)[number]) => engineText[l] };
  for (const [name, get] of Object.entries(sources)) {
    const tr = new Map<string, string>();
    shape(name === "engine" ? JSON.parse(JSON.stringify(get("tr"), (_k, v) => (typeof v === "function" ? "fn" : v))) : get("tr"), "", tr);
    for (const l of locales) {
      const m = new Map<string, string>();
      shape(name === "engine" ? JSON.parse(JSON.stringify(get(l), (_k, v) => (typeof v === "function" ? "fn" : v))) : get(l), "", m);
      assert.deepEqual([...m.keys()].sort(), [...tr.keys()].sort(), `${name}/${l}: anahtarlar farklı`);
      for (const [k, v] of m) {
        assert.ok(v.trim().length > 0 || tr.get(k) === "", `${name}/${l}: ${k} boş`);
        assert.equal(vars(v), vars(tr.get(k) as string), `${name}/${l}: ${k} yer tutucuları farklı`);
      }
    }
  }
});

test("müşteri raporu istenen dilde, şirket raporu Türkçe üretilir", () => {
  const input = { ...emptyInput(), useCase: "ess" as const, loadMode: "direct" as const, directPowerW: 1500, runtimeHours: 4, acLoads: "yes" as const, tempMin: 5, tempMax: 30, environment: "indoor" as const, chargeSources: ["grid" as const] };
  const now = new Date("2026-06-01T10:00:00Z");
  const en = analyzeProject(input, now, "en");
  const de = analyzeProject(input, now, "de");
  const tr = analyzeProject(input, now, "tr");
  assert.match(en.customer.disclaimer, /preliminary assessment/);
  assert.match(de.customer.disclaimer, /Vorabbewertung/);
  assert.equal(en.customer.useCaseLabel, "Energy storage / backup power");
  assert.ok(en.customer.recommended.capacityRange.includes("."), "İngilizce ondalık ayırıcı nokta");
  assert.ok(de.customer.recommended.capacityRange.includes(","), "Almanca ondalık ayırıcı virgül");
  assert.deepEqual(en.company, tr.company, "şirket raporu dilden bağımsız (Türkçe)");
  assert.equal(en.issues.length, tr.issues.length);
});
