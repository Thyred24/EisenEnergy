import { NextResponse, type NextRequest } from "next/server";
import { getDeps, readPublicJson } from "@/lib/server";
import { submitProject } from "@/lib/services/projects";

export async function POST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "project", 4);
  if (error) return error;
  const r = await submitProject(getDeps(), body);
  return r.ok ? NextResponse.json(r.data) : NextResponse.json({ error: r.error, fieldErrors: r.fieldErrors }, { status: r.status });
}
