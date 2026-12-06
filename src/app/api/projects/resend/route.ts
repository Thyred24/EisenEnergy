import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { resendVerification } from "@/lib/services/projects";

/** Yeni doğrulama kodu ister: IP başına hız sınırı + kayıt/adres başına kalıcı sınırlar */
async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "verify-resend", 5, 10 * 60_000);
  if (error) return error;
  const r = await resendVerification(getDeps(req), body);
  const headers = { "cache-control": "no-store" };
  return r.ok ? NextResponse.json(r.data, { headers }) : NextResponse.json({ error: r.error }, { status: r.status, headers });
}

export const POST = withErrors(handlePOST);
