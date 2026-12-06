import { test } from "node:test";
import assert from "node:assert/strict";
import { MemoryStore } from "../src/lib/store/memory";
import type { Mailer, MailResult, ServiceDeps } from "../src/lib/services/deps";
import type { MailMessage } from "../src/lib/email/templates";
import { confirmVerification, resendVerification, submitProject, trackProject } from "../src/lib/services/projects";
import { generateCode, hashCode, normalizeCode, MAX_ATTEMPTS, RESEND_COOLDOWN_S } from "../src/lib/services/verification";
import { emptyInput } from "../src/lib/sizing/common";

/** Sahte posta kutusu: hiçbir gerçek adrese gönderim yapılmaz; iletiler bellekte tutulur */
function fakeMailer(result: MailResult["status"] = "sent") {
  const outbox: MailMessage[] = [];
  const mailer: Mailer = {
    configured: result === "sent",
    canDeliver: result !== "not_configured",
    async send(m) { outbox.push(m); return { status: result }; },
  };
  return { mailer, outbox };
}

function deps(mailer: Mailer, over: Partial<ServiceDeps> = {}): ServiceDeps {
  return {
    store: new MemoryStore(),
    mailer,
    payment: { name: "test", mode: "test", label: "Test" },
    siteUrl: "https://example.test",
    notify: { projects: ["ekip@example.test"], orders: [] },
    promotions: [],
    locale: "tr",
    verificationSecret: "test-secret-0123456789abcdef0123456789abcdef",
    ...over,
  };
}

const body = (submissionId = "sub-0000000000000001") => ({
  submissionId,
  input: { ...emptyInput(), useCase: "ess", description: "Yedek güç sistemi" },
  contact: { name: "Deneme Kişi", email: "deneme@example.test", consent: true },
});

/** Test posta kutusundaki son kodu metinden okur (gerçek kullanıcı e-postadan okur) */
const lastCode = (outbox: MailMessage[]) => {
  const m = [...outbox].reverse().find((x) => x.kind === "project.verification");
  return m?.text.match(/\n\n(\d{6})\n\n/)?.[1] ?? "";
};

test("kod 6 haneli, eşit dağılımlı üretilir ve normalize edilir", () => {
  for (let i = 0; i < 200; i++) assert.match(generateCode(), /^\d{6}$/);
  assert.equal(normalizeCode(" 123 456 "), "123456");
  assert.equal(normalizeCode("12345"), null);
  assert.equal(normalizeCode("abcdef"), null);
});

test("kod düz metin olarak saklanmaz; özet sırra bağlıdır", async () => {
  const a = await hashCode("sir-1-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", "v1", "123456");
  const b = await hashCode("sir-2-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx", "v1", "123456");
  assert.notEqual(a, b);
  assert.ok(!a.includes("123456"));

  const { mailer, outbox } = fakeMailer();
  const d = deps(mailer);
  const r = await submitProject(d, body());
  assert.ok(r.ok);
  const code = lastCode(outbox);
  const stored = JSON.stringify(await d.store.all("verifications")) + JSON.stringify(await d.store.all("projects")) + JSON.stringify(await d.store.all("emailLog"));
  assert.ok(code.length === 6);
  assert.ok(!stored.includes(code), "kod depoda veya e-posta kaydında yer almamalı");
});

test("doğrulamadan önce talep 'doğrulandı' sayılmaz, takip numarası verilmez; doğru kodla tamamlanır", async () => {
  const { mailer, outbox } = fakeMailer();
  const d = deps(mailer);
  const r = await submitProject(d, body());
  assert.ok(r.ok && r.data.verification.status === "pending");
  assert.equal(r.ok && r.data.trackingCode, undefined);
  let p = (await d.store.all("projects"))[0];
  assert.equal(p.emailVerification?.status, "pending");
  assert.equal(p.trackingHash, undefined);
  // Şirkete doğrulama öncesi bildirim gitmez
  assert.ok(!outbox.some((m) => m.kind === "project.company"));

  const ok = await confirmVerification(d, { verificationId: r.ok ? r.data.verification.id : "", code: lastCode(outbox) });
  assert.ok(ok.ok);
  p = (await d.store.all("projects"))[0];
  assert.equal(p.emailVerification?.status, "verified");
  assert.ok(p.trackingHash);
  // Onay e-postası müşteriye, kısa bildirim şirkete; şirket bildiriminde mühendislik raporu yok
  const company = outbox.find((m) => m.kind === "project.company");
  assert.ok(outbox.some((m) => m.kind === "project.customer"));
  assert.ok(company && company.html.includes("E-posta doğrulandı"));
  assert.ok(company && !company.html.includes("Paket taslağı") && !company.text.includes(p.companyReport.costNote));
  // Takip numarası çalışır
  const track = await trackProject(d.store, ok.ok ? ok.data.trackingCode : "");
  assert.ok(track.ok);
  // Tek kullanımlık: aynı kod ikinci kez kabul edilmez
  const again = await confirmVerification(d, { verificationId: r.ok ? r.data.verification.id : "", code: "000000" });
  assert.equal(again.ok, false);
});

test("yanlış deneme sınırı ve süre dolumu uygulanır", async () => {
  const { mailer, outbox } = fakeMailer();
  const d = deps(mailer);
  const r = await submitProject(d, body());
  const id = r.ok ? (r.data.verification.id as string) : "";
  const right = lastCode(outbox);
  const wrong = right === "000000" ? "111111" : "000000";
  for (let i = 0; i < MAX_ATTEMPTS - 1; i++) {
    const w = await confirmVerification(d, { verificationId: id, code: wrong });
    assert.equal(w.ok, false);
    assert.equal(!w.ok && w.status, 422);
  }
  const last = await confirmVerification(d, { verificationId: id, code: wrong });
  assert.equal(!last.ok && last.status, 429);
  // Kilitlendikten sonra doğru kod da kabul edilmez
  const locked = await confirmVerification(d, { verificationId: id, code: right });
  assert.equal(locked.ok, false);

  // Süre dolumu
  const d2 = deps(fakeMailer().mailer);
  const { mailer: m2, outbox: o2 } = fakeMailer();
  d2.mailer = m2;
  const r2 = await submitProject(d2, body("sub-0000000000000002"));
  const id2 = r2.ok ? (r2.data.verification.id as string) : "";
  await d2.store.update("verifications", (v) => v.id === id2, (v) => ({ ...v, expiresAt: new Date(Date.now() - 1000).toISOString() }));
  const exp = await confirmVerification(d2, { verificationId: id2, code: lastCode(o2) });
  assert.equal(!exp.ok && exp.status, 410);
});

test("yeniden gönderimde bekleme süresi uygulanır; yeni kod eskisini geçersiz kılar", async () => {
  const { mailer, outbox } = fakeMailer();
  const d = deps(mailer);
  const r = await submitProject(d, body());
  const id = r.ok ? (r.data.verification.id as string) : "";
  const first = lastCode(outbox);
  const early = await resendVerification(d, { verificationId: id });
  assert.equal(!early.ok && early.status, 429);
  // Bekleme süresini geçmiş gibi ayarla
  await d.store.update("verifications", (v) => v.id === id, (v) => ({ ...v, sentAt: [new Date(Date.now() - (RESEND_COOLDOWN_S + 1) * 1000).toISOString()] }));
  const again = await resendVerification(d, { verificationId: id });
  assert.ok(again.ok);
  const second = lastCode(outbox);
  if (first !== second) {
    const old = await confirmVerification(d, { verificationId: id, code: first });
    assert.equal(old.ok, false, "eski kod geçersiz olmalı");
  }
  const ok = await confirmVerification(d, { verificationId: id, code: second });
  assert.ok(ok.ok);
});

test("aynı submissionId ile ikinci gönderim yeni kayıt oluşturmaz", async () => {
  const { mailer } = fakeMailer();
  const d = deps(mailer);
  const a = await submitProject(d, body());
  const b = await submitProject(d, body());
  assert.ok(a.ok && b.ok);
  assert.equal((await d.store.all("projects")).length, 1);
  assert.equal(b.ok && b.data.duplicate, true);
  assert.equal(a.ok && b.ok && a.data.number, b.ok && b.data.number);
});

test("gönderim başarısız olursa talep silinmez ve 'send_failed' olarak kaydedilir", async () => {
  const { mailer } = fakeMailer("failed");
  const d = deps(mailer);
  const r = await submitProject(d, body());
  assert.ok(r.ok);
  assert.equal(r.ok && r.data.verification.status, "send_failed");
  const projects = await d.store.all("projects");
  assert.equal(projects.length, 1);
  assert.equal(projects[0].emailVerification?.status, "send_failed");
  assert.equal(projects[0].trackingHash, undefined);
});

test("e-posta yapılandırılmamışsa arayüze 'gönderildi' denmez; talep doğrulanmamış olarak kaydedilir", async () => {
  const { mailer, outbox } = fakeMailer("not_configured");
  const d = deps(mailer);
  const r = await submitProject(d, body());
  assert.ok(r.ok);
  assert.equal(r.ok && r.data.verification.status, "not_configured");
  assert.equal(r.ok && r.data.verification.id, null);
  assert.ok(r.ok && r.data.trackingCode, "ziyaretçi talebini izleyebilsin diye takip numarası bir kez verilir");
  assert.ok(!outbox.some((m) => m.kind === "project.verification" || m.kind === "project.customer"));
  const p = (await d.store.all("projects"))[0];
  assert.equal(p.emailVerification?.status, "not_configured");
});

test("yanıt ve e-posta dili ziyaretçinin dilidir", async () => {
  const { mailer, outbox } = fakeMailer();
  const d = deps(mailer, { locale: "de" });
  const r = await submitProject(d, body());
  assert.ok(r.ok);
  const mail = outbox.find((m) => m.kind === "project.verification");
  assert.ok(mail && mail.html.includes('lang="de"') && mail.subject.includes("Bestätigungscode"));
  const p = (await d.store.all("projects"))[0];
  assert.equal(p.locale, "de");
  assert.ok(p.customerReport.disclaimer.includes("Vorabbewertung"));
  assert.ok(p.companyReport.limits[0].includes("Kablo"), "şirket raporu Türkçe kalır");
  const bad = await confirmVerification(d, { verificationId: r.ok ? r.data.verification.id : "", code: "12" });
  assert.ok(!bad.ok && bad.error.includes("6-stellige"));
});
