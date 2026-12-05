import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson } from "@/lib/server";
import { previewPromo } from "@/lib/services/orders";

/** Promosyon kodu önizlemesi. İndirim sunucuda hesaplanır ve siparişte yeniden doğrulanır. */
export async function POST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "promo", 10, 10 * 60_000);
  if (error) return error;
  const r = await previewPromo(getDeps(), body);
  return r.ok ? NextResponse.json(r.data) : NextResponse.json({ error: r.error }, { status: r.status });
}
