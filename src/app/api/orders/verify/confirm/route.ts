import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { confirmOrderVerification } from "@/lib/services/orderVerification";

/** Sipariş öncesi doğrulama kodunu kontrol eder; yanıt asla kodu içermez */
async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "order-verify-confirm", 10, 10 * 60_000);
  if (error) return error;
  const r = await confirmOrderVerification(getDeps(req), body);
  const headers = { "cache-control": "no-store" };
  return r.ok ? NextResponse.json(r.data, { headers }) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status, headers });
}
export const POST = withErrors(handlePOST);
