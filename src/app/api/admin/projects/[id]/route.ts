import { NextResponse, type NextRequest } from "next/server";
import { getDeps, requireAdminApi } from "@/lib/server";
import { updateProject } from "@/lib/services/admin";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAdminApi(req);
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const r = await updateProject(getDeps(), session, id, body);
  return r ? NextResponse.json({ ok: true, statusChanged: r.statusChanged, email: r.email }) : NextResponse.json({ error: "Proje bulunamadı" }, { status: 404 });
}
