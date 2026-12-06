import { NextResponse, type NextRequest } from "next/server";
import { readPublicJson, withErrors } from "@/lib/server";
import { analyzeForCustomer } from "@/lib/services/projects";
import { localeFromRequest } from "@/i18n/server";

/** Müşteriye gösterilecek ön değerlendirme. Şirket raporu bu yanıtta YER ALMAZ. */
async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "analyze", 30);
  if (error) return error;
  const { issues, customer } = analyzeForCustomer(body.input, localeFromRequest(req));
  return NextResponse.json({ issues, customer });
}

export const POST = withErrors(handlePOST);
