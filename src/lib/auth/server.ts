import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { localizePath } from "@/i18n/config";
import { getLocale } from "@/i18n/server";
import { SESSION_COOKIE, getSessionSecret, verifySession } from "./session";

/** Sunucu bileşenleri ve route handler'lar için ikinci savunma katmanı */
export async function getAdmin() {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value, getSessionSecret());
}

export async function requireAdminPage() {
  const s = await getAdmin();
  if (!s) redirect(localizePath("/yonetim/giris", await getLocale()));
  return s;
}
