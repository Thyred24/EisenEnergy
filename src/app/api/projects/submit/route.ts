import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson, withErrors } from "@/lib/server";
import { submitProject } from "@/lib/services/projects";

async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "project", 4);
  if (error) return error;
  const r = await submitProject(getDeps(req), body);
  return r.ok ? NextResponse.json(r.data) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status });
}

export const POST = withErrors(handlePOST);
