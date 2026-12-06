import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { createOrder } from "@/lib/services/orders";

async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "order", 6);
  if (error) return error;
  const r = await createOrder(getDeps(req), body);
  return r.ok ? NextResponse.json(r.data) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status });
}

export const POST = withErrors(handlePOST);
