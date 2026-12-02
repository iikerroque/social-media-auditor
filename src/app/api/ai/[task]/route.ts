import { NextResponse } from "next/server";
import { canUseAi } from "@/lib/ai/access";
import { AiError, runAiTask } from "@/lib/ai/claude";
import { AI_TASKS, AiRequestSchema, type AiTask } from "@/lib/ai/schemas";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request, { params }: { params: Promise<{ task: string }> }) {
  const { task } = await params;
  if (!AI_TASKS.includes(task as AiTask)) {
    return NextResponse.json({ error: "Tarea de análisis desconocida.", code: "invalid_task" }, { status: 404 });
  }
  const access = await canUseAi();
  if (!access.allowed) return NextResponse.json({ error: access.reason, code: "forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de la petición no válido.", code: "bad_request" }, { status: 400 });
  }
  const parsed = AiRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Datos de entrada no válidos.", code: "bad_request" }, { status: 400 });

  try {
    const result = await runAiTask(task as AiTask, parsed.data.payload);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AiError) return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
    console.error("[ai]", task, err);
    return NextResponse.json({ error: "Error inesperado durante el análisis.", code: "unknown" }, { status: 500 });
  }
}
