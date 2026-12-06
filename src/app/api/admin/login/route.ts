import { NextResponse, type NextRequest } from "next/server";
import { authenticate } from "@/lib/auth/users";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, getSessionSecret, signSession } from "@/lib/auth/session";
import { clientIp, getDeps, withErrors } from "@/lib/server";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/services/admin";
import { str } from "@/lib/validation";
import { localeFromRequest } from "@/i18n/server";
import { serverMessages } from "@/i18n/server-messages";

async function handlePOST(req: NextRequest) {
  const t = serverMessages(localeFromRequest(req)).api;
  const ip = clientIp(req);
  const rl = rateLimit(`login:${ip}`, 5, 15 * 60_000);
  if (!rl.ok) return NextResponse.json({ error: t.loginTooMany }, { status: 429 });
  const secret = getSessionSecret();
  if (!secret) return NextResponse.json({ error: t.loginNotConfigured }, { status: 503 });
  let body: Record<string, unknown> = {};
  try { body = (await req.json()) as Record<string, unknown>; } catch { /* boş */ }
  const email = str(body.email, 160);
  const user = authenticate(email, typeof body.password === "string" ? body.password.slice(0, 200) : "");
  const { store } = getDeps();
  if (!user) {
    await audit(store, email || "bilinmiyor", "login.failed", ip);
    return NextResponse.json({ error: t.loginWrong }, { status: 401 });
  }
  await audit(store, user.email, "login.success", ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, await signSession(user, secret), {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}

export const POST = withErrors(handlePOST);
