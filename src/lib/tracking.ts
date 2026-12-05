/**
 * Proje takip numaraları.
 * Biçim: EE-T-XXXX-XXXX-XXXX-XXXX (16 karakter, 31 harfli alfabe ≈ 79 bit rastgelelik).
 * Sistemde yalnızca SHA-256 özeti saklanır; numara tahmin edilemez ve veritabanı
 * sızsa bile özetten geri elde edilemez.
 */
import { randomCode } from "./format";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const BODY_LEN = 16;

export function generateTrackingCode() {
  const raw = randomCode(BODY_LEN);
  return `EE-T-${raw.match(/.{4}/g)!.join("-")}`;
}

/** Kullanıcı girdisini (boşluk, küçük harf, tire farkları) kanonik biçime çevirir; geçersizse null */
export function normalizeTrackingCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const compact = input.toUpperCase().replace(/[\s-]/g, "");
  const body = compact.startsWith("EET") ? compact.slice(3) : compact;
  if (body.length !== BODY_LEN) return null;
  for (const ch of body) if (!ALPHABET.includes(ch)) return null;
  return `EE-T-${body.match(/.{4}/g)!.join("-")}`;
}

export async function hashTrackingCode(code: string) {
  const data = new TextEncoder().encode(`eisen-tracking:${code}`);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
