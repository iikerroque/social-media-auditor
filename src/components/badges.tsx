import { Bot, Calculator, Database, FileSpreadsheet, FlaskConical, PenLine, Plug, Sigma } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip } from "@/components/ui/tooltip";
import { NARRATIVE_LABELS, PRIORITY_LABELS, SOURCE_LABELS, SOURCE_SHORT, STATUS_LABELS } from "@/lib/labels";
import type { ActionStatus, DataSource, NarrativeSource, Priority } from "@/lib/types";

const SOURCE_ICON = { manual: PenLine, csv: FileSpreadsheet, integration: Plug, estimate: Sigma, demo: FlaskConical } as const;

export function SourceBadge({ source }: { source: DataSource }) {
  const Icon = SOURCE_ICON[source];
  return (
    <Tooltip content={`Origen del dato: ${SOURCE_LABELS[source]}`}>
      <span>
        <Badge variant={source === "demo" ? "warn" : source === "estimate" ? "info" : "outline"}>
          <Icon />
          {SOURCE_SHORT[source]}
        </Badge>
      </span>
    </Tooltip>
  );
}

export function NarrativeBadge({ source, model }: { source: NarrativeSource; model?: string | null }) {
  const Icon = source === "ai" ? Bot : source === "demo" ? FlaskConical : Calculator;
  return (
    <Tooltip
      content={
        source === "ai"
          ? `Texto redactado por IA${model ? ` (${model})` : ""} a partir de los datos y criterios calculados. Las puntuaciones las calcula el motor de reglas.`
          : source === "demo"
            ? "Texto de ejemplo para el modo demostración."
            : "Texto generado automáticamente a partir de los criterios cumplidos e incumplidos."
      }
    >
      <span>
        <Badge variant={source === "ai" ? "info" : source === "demo" ? "warn" : "default"}>
          <Icon />
          {NARRATIVE_LABELS[source]}
        </Badge>
      </span>
    </Tooltip>
  );
}

export function ScoredByRulesBadge() {
  return (
    <Tooltip content="La puntuación se calcula con criterios documentados y reproducibles. Consulta la página Metodología.">
      <span>
        <Badge variant="default">
          <Database />
          Puntuación por criterios
        </Badge>
      </span>
    </Tooltip>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge variant={priority === "alta" ? "danger" : priority === "media" ? "warn" : "lime"}>Prioridad {PRIORITY_LABELS[priority].toLowerCase()}</Badge>;
}

export function StatusBadge({ status }: { status: ActionStatus }) {
  return <Badge variant={status === "completada" ? "lime" : status === "en_curso" ? "info" : "outline"}>{STATUS_LABELS[status]}</Badge>;
}

export function DemoBadge() {
  return (
    <Badge variant="warn">
      <FlaskConical />
      Demo
    </Badge>
  );
}
