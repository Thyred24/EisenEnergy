import { NextResponse, type NextRequest } from "next/server";
import { getDeps, requireAdminApi, withErrors } from "@/lib/server";
import { updateProductOverride } from "@/lib/services/admin";

async function handlePATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAdminApi(req);
  if (error) return error;
  if (session.role === "engineer") return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const r = await updateProductOverride(getDeps().store, session, id, body);
  return r ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Ürün bulunamadı" }, { status: 404 });
}

export const PATCH = withErrors(handlePATCH);
