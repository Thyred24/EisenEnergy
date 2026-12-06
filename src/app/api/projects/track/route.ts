import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { trackProject } from "@/lib/services/projects";
import { localeFromRequest } from "@/i18n/server";

/**
 * Takip numarasıyla proje aşaması. Sıkı hız sınırı (10 istek / 10 dk / IP) ve
 * geçersiz biçim ile kayıt yok durumları için aynı yanıt kullanılır.
 */
async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "project-track", 10, 10 * 60_000);
  if (error) return error;
  const r = await trackProject(getDeps(req).store, body.code, localeFromRequest(req));
  return r.ok
    ? NextResponse.json(r.data, { headers: { "cache-control": "no-store" } })
    : NextResponse.json({ error: r.error }, { status: r.status, headers: { "cache-control": "no-store" } });
}

export const POST = withErrors(handlePOST);
