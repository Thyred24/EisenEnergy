import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, getSessionSecret, verifySession } from "./lib/auth/session";

/** Yönetim alanını korur. Giriş sayfası ve giriş API'si hariç her istek oturum ister. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/yonetim/giris" || pathname === "/api/admin/login") return NextResponse.next();
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());
  if (session) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/yonetim/giris";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/yonetim/:path*", "/api/admin/:path*"] };
