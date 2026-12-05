import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, getSessionSecret, verifySession } from "./session";

/** Sunucu bileşenleri ve route handler'lar için ikinci savunma katmanı */
export async function getAdmin() {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value, getSessionSecret());
}

export async function requireAdminPage() {
  const s = await getAdmin();
  if (!s) redirect("/yonetim/giris");
  return s;
}
