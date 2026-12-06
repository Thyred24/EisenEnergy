import { NextResponse, type NextRequest } from "next/server";
import { localeFromRequest } from "@/i18n/server";
import { serverMessages } from "@/i18n/server-messages";
import { getDeps, requireAdminApi, withErrors } from "@/lib/server";
import { updateProject } from "@/lib/services/admin";

async function handlePATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireAdminApi(req);
  if (error) return error;
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const r = await updateProject(getDeps(req), session, id, body);
  return r ? NextResponse.json({ ok: true, statusChanged: r.statusChanged, email: r.email, emailSkipped: r.emailSkipped }) : NextResponse.json({ error: serverMessages(localeFromRequest(req)).api.notFound }, { status: 404 });
}

export const PATCH = withErrors(handlePATCH);
