import { NextResponse, type NextRequest } from "next/server";
import { getDeps, requireAdminApi, withErrors } from "@/lib/server";
import { audit, ordersCsv, projectsCsv } from "@/lib/services/admin";

async function handleGET(req: NextRequest) {
  const { session, error } = await requireAdminApi(req);
  if (error) return error;
  const type = req.nextUrl.searchParams.get("type");
  const { store } = getDeps();
  let csv: string;
  if (type === "projects") csv = projectsCsv(await store.all("projects"));
  else if (type === "orders") csv = ordersCsv(await store.all("orders"));
  else return NextResponse.json({ error: "Geçersiz tür" }, { status: 400 });
  await audit(store, session, `export.${type}`);
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="eisen-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}

export const GET = withErrors(handleGET);
