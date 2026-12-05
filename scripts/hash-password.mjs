// Yönetici şifresi için scrypt özeti üretir.
// Kullanım: npm run admin:hash -- "GüçlüŞifre123!"
import { scryptSync, randomBytes } from "node:crypto";

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Kullanım: npm run admin:hash -- "en-az-10-karakterli-sifre"');
  process.exit(1);
}
const N = 16384;
const salt = randomBytes(16).toString("base64url");
const hash = scryptSync(password, salt, 64, { N, r: 8, p: 1 }).toString("base64url");
console.log(`scrypt$${N}$${salt}$${hash}`);
