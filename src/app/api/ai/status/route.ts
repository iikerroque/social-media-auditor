import { NextResponse } from "next/server";
import { canUseAi } from "@/lib/ai/access";
import { AI_MODEL, isAiConfigured } from "@/lib/ai/claude";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isAiConfigured();
  const access = configured ? await canUseAi() : { allowed: false, reason: "Falta ANTHROPIC_API_KEY en el servidor." };
  return NextResponse.json({ configured, available: configured && access.allowed, model: configured ? AI_MODEL : null, reason: access.reason ?? null });
}
