/**
 * SMTP giriş testi — e-posta GÖNDERMEZ, yalnızca sunucuya bağlanıp kullanıcı adı/şifreyi dener.
 * .env.local dosyasını Next.js ile AYNI kurallarla okur ($ ve # gibi karakterler dahil).
 * Şifreyi asla yazdırmaz; yalnızca uzunluğunu ve şüpheli karakter içerip içermediğini gösterir.
 *
 * Kullanım:  npm run email:test
 */
import nextEnv from "@next/env";
import nodemailer from "nodemailer";

nextEnv.loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });
const { SMTP_HOST, SMTP_PORT = "587", SMTP_SECURE, SMTP_USER, SMTP_PASS = "", MAIL_FROM } = process.env;
const port = Number(SMTP_PORT);
const secure = SMTP_SECURE ? SMTP_SECURE === "true" : port === 465;

console.log("SMTP ayarları (.env.local okunduktan sonra):");
console.log("  SMTP_HOST :", SMTP_HOST || "(boş)");
console.log("  SMTP_PORT :", port, secure ? "(doğrudan TLS)" : "(STARTTLS)");
console.log("  SMTP_USER :", SMTP_USER ? JSON.stringify(SMTP_USER) : "(boş)");
console.log("  SMTP_PASS :", SMTP_PASS ? `${SMTP_PASS.length} karakter okundu` : "(boş)");
if (SMTP_PASS !== SMTP_PASS.trim()) console.log("  ⚠ Şifrenin başında/sonunda boşluk var.");
if (/^["']|["']$/.test(SMTP_PASS)) console.log("  ⚠ Şifre tırnak işaretiyle başlıyor/bitiyor — tırnaklar şifreye dahil okunmuş olabilir.");
console.log("  MAIL_FROM :", MAIL_FROM || "(boş)");
if (SMTP_USER && MAIL_FROM && !MAIL_FROM.toLowerCase().includes(SMTP_USER.toLowerCase())) console.log("  ⚠ MAIL_FROM adresi SMTP_USER ile aynı değil; sunucu reddedebilir.");
if (SMTP_USER && !SMTP_USER.includes("@")) console.log("  ⚠ SMTP_USER adresin tamamı olmalı (ör. bildirim@eisenenergy.com).");
if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) { console.log("\n✖ Eksik ayar var; .env.local dosyasını kontrol edin."); process.exit(1); }

// Şifrenin ASCII dışı karakter (ı, ş, ğ, ü, ö, ç vb.) içerip içermediği — içerik gösterilmez
if (/[^\x20-\x7E]/.test(SMTP_PASS)) console.log("  ⚠ Şifrede Türkçe/ASCII dışı karakter var; bazı sunucular SMTP'de bunu farklı yorumlar. Yalnızca İngilizce harf ve rakam deneyin.");

const base = { host: SMTP_HOST, port, secure, requireTLS: port === 587, connectionTimeout: 10000 };
let ok = false;
// Önce bağlantı ve sunucunun desteklediği giriş yöntemleri (şifresiz)
try {
  const probe = nodemailer.createTransport({ ...base });
  await probe.verify();
} catch { /* şifresiz doğrulama beklenen şekilde başarısız olabilir */ }

for (const method of ["PLAIN", "LOGIN"]) {
  const t = nodemailer.createTransport({ ...base, authMethod: method, auth: { user: SMTP_USER, pass: SMTP_PASS } });
  try {
    await t.verify();
    console.log(`\n✔ Giriş BAŞARILI (${method}). Sunucuyu yeniden başlatın (Ctrl + C → npm run dev) ve siteden tekrar deneyin.`);
    ok = true;
    break;
  } catch (e) {
    console.log(`\n✖ ${method} ile giriş başarısız: ${e.code ?? e.name}${e.responseCode ? ` (${e.responseCode})` : ""}`);
    // Sunucunun kendi yanıt metni (şifre içermez)
    if (e.response) console.log("  Sunucu yanıtı:", String(e.response).replace(/[\r\n]+/g, " ").slice(0, 200));
    if (e.code !== "EAUTH") {
      if (/certificate|altnames|self.signed/i.test(String(e.message))) console.log("  Sertifika uyuşmazlığı: hosting firmasından SMTP için sertifikalı sunucu adını isteyin.");
      else if (e.code === "ENOTFOUND") console.log("  Sunucu adı bulunamadı: SMTP_HOST'u veya alan adının DNS durumunu kontrol edin.");
      else console.log("  Bağlantı sorunu:", String(e.message).slice(0, 160));
      break;
    }
  }
}
if (!ok) process.exit(1);
