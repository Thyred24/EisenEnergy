import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { startOrderVerification } from "@/lib/services/orderVerification";

/** Sipariş öncesi doğrulama kodu gönderir / yeniden gönderir (IP + adres + kayıt sınırları) */
async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "order-verify", 6, 10 * 60_000);
  if (error) return error;
  const r = await startOrderVerification(getDeps(req), body);
  const headers = { "cache-control": "no-store" };
  return r.ok ? NextResponse.json(r.data, { headers }) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status, headers });
}
export const POST = withErrors(handlePOST);
