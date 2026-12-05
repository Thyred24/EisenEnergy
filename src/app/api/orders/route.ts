import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson } from "@/lib/server";
import { createOrder } from "@/lib/services/orders";

export async function POST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "order", 6);
  if (error) return error;
  const r = await createOrder(getDeps(), body);
  return r.ok ? NextResponse.json(r.data) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status });
}
