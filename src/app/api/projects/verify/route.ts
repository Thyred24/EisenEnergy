import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { confirmVerification } from "@/lib/services/projects";

/**
 * Doğrulama kodunu kontrol eder. IP başına sıkı hız sınırı (10 / 10 dk) + kayıt başına
 * kalıcı deneme sınırı uygulanır. Yanıt hiçbir zaman kodu içermez.
 */
async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "verify", 10, 10 * 60_000);
  if (error) return error;
  const r = await confirmVerification(getDeps(req), body);
  const headers = { "cache-control": "no-store" };
  return r.ok ? NextResponse.json(r.data, { headers }) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status, headers });
}

export const POST = withErrors(handlePOST);
