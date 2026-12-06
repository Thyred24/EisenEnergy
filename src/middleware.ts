import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, getSessionSecret, verifySession } from "./lib/auth/session";
import { LOCALE_HEADER, PATH_HEADER, localizePath, splitLocale } from "./i18n/config";

/**
 * 1) Dil: /en/... ve /de/... istekleri öneksiz sayfaya iç yönlendirilir (rewrite);
 *    dil ve yol, istek başlıklarıyla sunucu bileşenlerine iletilir. /tr/... öneksiz adrese yönlenir.
 * 2) Yönetim alanını korur: giriş sayfası ve giriş API'si hariç her istek oturum ister.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (pathname.startsWith("/api/admin/") && pathname !== "/api/admin/login") {
      const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());
      if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  if (pathname === "/tr" || pathname.startsWith("/tr/")) {
    const url = req.nextUrl.clone();
    url.pathname = splitLocale(pathname).path;
    return NextResponse.redirect(url, 308);
  }

  const { locale, path } = splitLocale(pathname);

  if (path === "/yonetim" || (path.startsWith("/yonetim/") && path !== "/yonetim/giris")) {
    const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value, getSessionSecret());
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = localizePath("/yonetim/giris", locale);
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const headers = new Headers(req.headers);
  headers.set(LOCALE_HEADER, locale);
  headers.set(PATH_HEADER, path);

  if (path !== pathname) {
    const url = req.nextUrl.clone();
    url.pathname = path;
    url.search = search;
    return NextResponse.rewrite(url, { request: { headers } });
  }
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Statik dosyalar ve Next.js iç yolları hariç tüm istekler
  matcher: ["/((?!_next/|brand/|favicon|icon\\.png|apple-icon\\.png|robots\\.txt|sitemap\\.xml).*)"],
};
