import { NextResponse, type NextRequest } from "next/server";
import { readPublicJson } from "@/lib/server";
import { analyzeForCustomer } from "@/lib/services/projects";

/** Müşteriye gösterilecek ön değerlendirme. Şirket raporu bu yanıtta YER ALMAZ. */
export async function POST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "analyze", 30);
  if (error) return error;
  const { issues, customer } = analyzeForCustomer(body.input);
  return NextResponse.json({ issues, customer });
}
