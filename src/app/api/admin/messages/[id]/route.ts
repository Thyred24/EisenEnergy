import { NextResponse, type NextRequest } from "next/server";
import { getDeps, requireAdminApi } from "@/lib/server";
import { setMessageHandled } from "@/lib/services/admin";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAdminApi(req);
  if (error) return error;
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { handled?: boolean };
  const r = await setMessageHandled(getDeps().store, session, id, body.handled !== false);
  return r ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Mesaj bulunamadı" }, { status: 404 });
}
