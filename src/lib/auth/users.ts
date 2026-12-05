import "server-only";
import { scryptSync, timingSafeEqual } from "node:crypto";
import type { SessionPayload } from "./session";

interface AdminUser { email: string; name: string; role: SessionPayload["role"]; passwordHash: string }

export const DEV_ADMIN = { email: "admin@eisen.local", password: "eisen-gelistirme" };

export function adminUsersConfigured() {
  return parseUsers().length > 0;
}

function parseUsers(): AdminUser[] {
  const raw = process.env.ADMIN_USERS;
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as AdminUser[];
    return Array.isArray(list) ? list.filter((u) => u.email && u.passwordHash) : [];
  } catch {
    console.error("[auth] ADMIN_USERS JSON olarak okunamadı");
    return [];
  }
}

function verifyHash(password: string, stored: string) {
  const [algo, nStr, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = scryptSync(password, salt, expected.length, { N: Number(nStr) || 16384, r: 8, p: 1 });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Yönetici doğrulama. ADMIN_USERS tanımlı değilse YALNIZCA geliştirme ortamında
 * geçici bir geliştirici hesabı kabul edilir; yayında giriş tamamen kapalıdır.
 */
export function authenticate(email: string, password: string): Omit<SessionPayload, "exp"> | null {
  const users = parseUsers();
  const e = email.trim().toLowerCase();
  if (users.length) {
    const u = users.find((x) => x.email.toLowerCase() === e);
    if (!u) { verifyHash(password, "scrypt$16384$c2FsdA$aGFzaA"); return null; }
    return verifyHash(password, u.passwordHash) ? { email: u.email, name: u.name || u.email, role: u.role || "admin" } : null;
  }
  if (process.env.NODE_ENV !== "production" && e === DEV_ADMIN.email && password === DEV_ADMIN.password) {
    return { email: DEV_ADMIN.email, name: "Geliştirici", role: "admin" };
  }
  return null;
}
