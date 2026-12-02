import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDemoDataset, DEMO_AUDIT_ID } from "../data/demo";
import { CATEGORY_WEIGHTS } from "./benchmarks";
import { buildPlanRules, computeGlobal, priorityFor, scoreAudit } from "./engine";
import { parseMetricsCsv, parseNumber } from "../csv";
import { addDays, postsInPeriod } from "../utils";
import type { AuditBundle } from "../types";

function demoBundle(auditId = DEMO_AUDIT_ID): AuditBundle {
  const d = buildDemoDataset();
  const audit = d.audits.find((a) => a.id === auditId)!;
  return {
    brand: d.brands.find((b) => b.id === audit.brand_id)!,
    audit,
    profiles: d.profiles.filter((p) => p.audit_id === auditId),
    competitors: d.competitors.filter((c) => c.audit_id === auditId),
    metrics: d.metrics.filter((m) => m.audit_id === auditId),
    posts: postsInPeriod(d.posts.filter((p) => p.brand_id === audit.brand_id), audit),
  };
}

test("las publicaciones se limitan al periodo de la auditoría", () => {
  const d = buildDemoDataset();
  for (const audit of d.audits) {
    const posts = postsInPeriod(d.posts, audit);
    assert.ok(posts.length > 0, audit.id);
    assert.ok(posts.every((p) => p.published_at >= audit.period_start! && p.published_at <= audit.period_end!));
  }
});

test("la puntuación es determinista", () => {
  const b = demoBundle();
  const a = scoreAudit(b);
  const c = scoreAudit(structuredClone(b));
  assert.equal(a.global_score, c.global_score);
  assert.deepEqual(
    a.categories.map((x) => [x.key, x.score, x.coverage]),
    c.categories.map((x) => [x.key, x.score, x.coverage]),
  );
});

test("el resultado demo almacenado coincide con el motor", () => {
  const d = buildDemoDataset();
  const stored = d.results.find((r) => r.audit_id === DEMO_AUDIT_ID)!;
  assert.equal(scoreAudit(demoBundle()).global_score, stored.global_score);
});

test("todas las puntuaciones están en 0-100 y la prioridad sigue la puntuación", () => {
  const r = scoreAudit(demoBundle());
  assert.equal(r.categories.length, 8);
  for (const c of r.categories) {
    if (c.score !== null) {
      assert.ok(c.score >= 0 && c.score <= 100, `${c.key} fuera de rango`);
      assert.equal(c.priority, priorityFor(c.score));
    }
  }
});

test("la global es la media ponderada de las categorías puntuadas", () => {
  const r = scoreAudit(demoBundle());
  const scored = r.categories.filter((c) => c.score !== null);
  const w = scored.reduce((a, c) => a + CATEGORY_WEIGHTS[c.key], 0);
  const expected = Math.round(scored.reduce((a, c) => a + (c.score as number) * CATEGORY_WEIGHTS[c.key], 0) / w);
  assert.equal(r.global_score, expected);
  assert.equal(computeGlobal(r.categories).global, expected);
});

test("sin métricas ni publicaciones no se inventan puntuaciones de engagement ni contenido", () => {
  const b = { ...demoBundle(), metrics: [], posts: [] };
  const r = scoreAudit(b);
  const cat = (k: string) => r.categories.find((c) => c.key === k)!;
  assert.equal(cat("engagement").score, null);
  assert.equal(cat("contenidos").score, null);
  assert.ok(r.data_coverage < 100);
  assert.ok(r.warnings.length > 0);
});

test("sin ningún dato no hay puntuación global", () => {
  const b = { ...demoBundle(), profiles: [], metrics: [], posts: [], competitors: [] };
  const r = scoreAudit(b);
  assert.equal(r.global_score, null);
});

test("el plan cubre 4 semanas dentro de los 30 días", () => {
  const b = demoBundle();
  const start = "2026-12-01";
  const { plan, items } = buildPlanRules(b, scoreAudit(b), start);
  assert.ok(items.length > 0);
  assert.deepEqual([...new Set(items.map((i) => i.week))].sort(), [1, 2, 3, 4]);
  for (const i of items) {
    assert.ok(i.due_date >= start && i.due_date <= addDays(start, 29), `${i.title}: ${i.due_date}`);
    assert.equal(i.status, "pendiente");
  }
  assert.ok(plan.objectives.length > 0);
});

test("parseNumber admite formatos españoles", () => {
  assert.equal(parseNumber("12.400"), 12400);
  assert.equal(parseNumber("2,5"), 2.5);
  assert.equal(parseNumber("1.234,5"), 1234.5);
  assert.equal(parseNumber(""), null);
  assert.ok(Number.isNaN(parseNumber("abc")), "un valor no numérico se marca como inválido");
});

test("el CSV se importa con punto y coma, ignora columnas desconocidas y reporta errores", () => {
  const csv = "red;alcance;me_gusta;columna_rara\ninstagram;12.400;640;x\nmyspace;1;2;3\n";
  const { rows, errors, ignoredColumns } = parseMetricsCsv(csv);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].network, "instagram");
  assert.equal(rows[0].reach, 12400);
  assert.deepEqual(ignoredColumns, ["columna_rara"]);
  assert.ok(errors.some((e) => /myspace/i.test(e)));
});
