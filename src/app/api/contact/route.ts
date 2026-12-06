import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { submitContact } from "@/lib/services/contact";

async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "contact", 5);
  if (error) return error;
  const r = await submitContact(getDeps(req), body);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status });
}

export const POST = withErrors(handlePOST);
