import { NextResponse, type NextRequest } from "next/server";
import { readPublicJson, withErrors } from "@/lib/server";
import { interpretText } from "@/lib/ai/claude";
import { sanitizeProjectInput, str } from "@/lib/validation";
import { localeFromRequest } from "@/i18n/server";
import { serverMessages } from "@/i18n/server-messages";

async function handlePOST(req: NextRequest) {
  const { body, error } = await readPublicJson(req, "interpret", 10);
  if (error) return error;
  const text = str(body.text, 4000);
  if (text.length < 10) return NextResponse.json({ error: serverMessages(localeFromRequest(req)).api.interpretShort }, { status: 400 });
  const r = await interpretText(text);
  // Yapay zekâ çıktısı da aynı doğrulamadan geçer; yalnızca tanınan alanlar döner
  const clean = sanitizeProjectInput({ ...r.patch, description: text });
  const patch: Record<string, unknown> = {};
  for (const k of Object.keys(r.patch)) patch[k] = (clean as unknown as Record<string, unknown>)[k];
  return NextResponse.json({ mode: r.mode, patch, found: r.found });
}

export const POST = withErrors(handlePOST);
