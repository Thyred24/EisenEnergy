import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson } from "@/lib/server";
import { trackOrder } from "@/lib/services/orders";

export async function POST(req: NextRequest) {
  // Numara tahminine karşı sıkı hız sınırı
  const { body, error } = await readPublicJson(req, "track", 10, 10 * 60_000);
  if (error) return error;
  const r = await trackOrder(getDeps(), body);
  return r.ok ? NextResponse.json(r.data) : NextResponse.json({ error: r.error }, { status: r.status });
}
