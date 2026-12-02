"use client";

import { Circle, Document, Font, Page, Path, StyleSheet, Svg, Text, View, pdf } from "@react-pdf/renderer";
import { ACTION_CATEGORY_LABELS, CATEGORY_LABELS, FORMAT_LABELS, NARRATIVE_LABELS, NETWORK_LABELS, PRIORITY_LABELS, scoreLevel, SOURCE_SHORT } from "@/lib/labels";
import { CATEGORY_WEIGHTS } from "@/lib/scoring/benchmarks";
import { networkStats } from "@/lib/scoring/stats";
import type { Report } from "@/lib/types";
import { addDays, fmtDate, fmtNumber, fmtPct } from "@/lib/utils";

let fontsRegistered = false;
export function registerFonts(baseOverride?: string) {
  if (fontsRegistered) return;
  const base = baseOverride ?? (typeof window !== "undefined" ? `${window.location.origin}/fonts` : "");
  if (!base) return;
  Font.register({
    family: "Inter",
    fonts: [
      { src: `${base}/inter-latin-400-normal.woff`, fontWeight: 400 },
      { src: `${base}/inter-latin-500-normal.woff`, fontWeight: 500 },
      { src: `${base}/inter-latin-600-normal.woff`, fontWeight: 600 },
      { src: `${base}/inter-latin-700-normal.woff`, fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((w) => [w]);
  fontsRegistered = true;
}

const C = { ink: "#172033", soft: "#3A4559", muted: "#788397", line: "#E7EAF0", bg: "#F8F9FA", lime: "#B7F36B", limeStrong: "#8FD43C", limeInk: "#2F4A0C", danger: "#D64545", warn: "#C98A14" };
const scoreHex = (s: number | null) => (s === null ? "#C9CED8" : s >= 75 ? C.limeStrong : s >= 50 ? "#E0A93B" : C.danger);

const st = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 9.5, color: C.soft, paddingTop: 28, paddingBottom: 56, paddingHorizontal: 48, backgroundColor: "#FFFFFF" },
  kicker: { fontSize: 7.5, letterSpacing: 1.4, textTransform: "uppercase", color: C.muted, fontWeight: 600, marginBottom: 6 },
  h1: { fontSize: 22, fontWeight: 700, color: C.ink, marginBottom: 14, letterSpacing: -0.4 },
  h2: { fontSize: 13, fontWeight: 600, color: C.ink, marginBottom: 6 },
  h3: { fontSize: 10.5, fontWeight: 600, color: C.ink, marginBottom: 4 },
  p: { fontSize: 9.5, color: C.soft, marginBottom: 6, lineHeight: 1.45 },
  small: { fontSize: 8, color: C.muted, lineHeight: 1.4 },
  card: { borderWidth: 0.75, borderColor: C.line, padding: 12, marginBottom: 10 },
  row: { flexDirection: "row" },
  bullet: { flexDirection: "row", marginBottom: 3 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 4.5, marginRight: 6 },
  th: { fontSize: 7.5, color: C.muted, fontWeight: 600, paddingVertical: 5, paddingHorizontal: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  td: { fontSize: 8.5, color: C.ink, paddingVertical: 5, paddingHorizontal: 4 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: C.line },
  badge: { fontSize: 7, paddingVertical: 2, paddingHorizontal: 5, borderRadius: 3, fontWeight: 600 },
});

function Bullets({ items, color = C.ink }: { items: string[]; color?: string }) {
  if (!items.length) return <Text style={st.small}>—</Text>;
  return (
    <View>
      {items.map((t, i) => (
        <View key={i} style={st.bullet} wrap={false}>
          <View style={[st.dot, { backgroundColor: color }]} />
          <Text style={{ flex: 1, fontSize: 9, lineHeight: 1.4 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

function ScoreCircle({ score, size = 120, dark }: { score: number | null; size?: number; dark?: boolean }) {
  const r = size / 2 - 7;
  const pct = score === null ? 0 : score / 100;
  const angle = pct * 2 * Math.PI - Math.PI / 2;
  const x = size / 2 + r * Math.cos(angle);
  const y = size / 2 + r * Math.sin(angle);
  const large = pct > 0.5 ? 1 : 0;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={dark ? "#2A3550" : "#EEF0F4"} strokeWidth={8} fill="none" />
        {pct > 0 && pct < 1 && <Path d={`M ${size / 2} ${size / 2 - r} A ${r} ${r} 0 ${large} 1 ${x} ${y}`} stroke={dark ? C.lime : scoreHex(score)} strokeWidth={8} fill="none" strokeLinecap="round" />}
        {pct >= 1 && <Circle cx={size / 2} cy={size / 2} r={r} stroke={dark ? C.lime : scoreHex(score)} strokeWidth={8} fill="none" />}
      </Svg>
      <View style={{ position: "absolute", top: 0, left: 0, width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: size * 0.3, fontWeight: 700, color: dark ? "#FFFFFF" : C.ink }}>{score ?? "—"}</Text>
        <Text style={{ fontSize: 7.5, color: dark ? "#A9B2C3" : C.muted }}>de 100</Text>
      </View>
    </View>
  );
}

function Bar({ value, color, width = 140 }: { value: number | null; color?: string; width?: number }) {
  return (
    <View style={{ width, height: 5, backgroundColor: "#EEF0F4", borderRadius: 3 }}>
      {(value ?? 0) > 2 && <View style={{ width: (width * Math.min(100, value as number)) / 100, height: 5, backgroundColor: color ?? scoreHex(value), borderRadius: 2.5 }} />}
    </View>
  );
}

function Chrome({ brand, title }: { brand: string; title: string }) {
  // Cabecera fija en flujo normal (el número de página dinámico no se dibuja dentro de elementos absolutos).
  return (
    <>
      <View fixed style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 0.5, borderBottomColor: C.line, paddingBottom: 6, marginBottom: 22 }}>
        <Text style={{ fontSize: 7.5, color: C.muted }}>{`${brand} · Auditoría de presencia digital`}</Text>
        <View style={{ flexDirection: "row" }}>
          <Text style={{ fontSize: 7.5, color: C.muted }}>{`${title} · `}</Text>
          <Text style={{ fontSize: 7.5, color: C.muted, width: 34, textAlign: "right" }} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </View>
      <Text fixed style={{ position: "absolute", bottom: 24, left: 48, fontSize: 7.5, color: C.muted }}>Social Media Auditor</Text>
    </>
  );
}

function Section({ n, title, children, breakBefore = true }: { n: number; title: string; children: React.ReactNode; breakBefore?: boolean }) {
  return (
    <View break={breakBefore}>
      <Text style={st.kicker}>{String(n).padStart(2, "0")}</Text>
      <Text style={st.h1}>{title}</Text>
      {children}
    </View>
  );
}

export function ReportDocument({ report }: { report: Report }) {
  const { brand, audit, profiles, competitors, metrics, result, plan, items } = report.snapshot;
  const stats = networkStats(profiles, metrics);
  const lvl = scoreLevel(result.global_score);
  const isDemo = audit.is_demo || brand.is_demo;
  const ca = result.content_analysis;

  return (
    <Document title={report.title} author="Social Media Auditor" subject={`Auditoría de ${brand.name}`} language="es">
      {/* 1. Portada */}
      <Page size="A4" style={{ fontFamily: "Inter", backgroundColor: C.ink, padding: 56, color: "#FFFFFF" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ width: 22, height: 22, borderRadius: 5, backgroundColor: "#22304A", alignItems: "center", justifyContent: "center" }}>
            <Svg width={14} height={14} viewBox="0 0 32 32">
              <Path d="M5 22 13 13l5 5L27 8" stroke={C.lime} strokeWidth={4} fill="none" />
            </Svg>
          </View>
          <Text style={{ fontSize: 9, color: "#A9B2C3", fontWeight: 500 }}>Social Media Auditor</Text>
        </View>
        <View style={{ marginTop: 150 }}>
          <View style={{ width: 48, height: 4, backgroundColor: C.lime, marginBottom: 22 }} />
          <Text style={{ fontSize: 10, letterSpacing: 2, color: "#A9B2C3", textTransform: "uppercase", fontWeight: 600 }}>Auditoría de presencia digital</Text>
          <Text style={{ fontSize: 44, fontWeight: 700, marginTop: 10, letterSpacing: -1 }}>{brand.name}</Text>
          <Text style={{ fontSize: 12, color: "#C9D0DC", marginTop: 8 }}>
            {brand.sector} · {brand.location}
          </Text>
        </View>
        <View style={{ marginTop: 70, flexDirection: "row", alignItems: "center", gap: 24 }}>
          <ScoreCircle score={result.global_score} size={118} dark />
          <View>
            <Text style={{ fontSize: 10, color: "#A9B2C3" }}>Puntuación global</Text>
            <Text style={{ fontSize: 20, fontWeight: 600, marginTop: 2 }}>{lvl.label}</Text>
            <Text style={{ fontSize: 9, color: "#A9B2C3", marginTop: 4 }}>Cobertura de datos: {result.data_coverage} %{result.provisional ? " · provisional" : ""}</Text>
          </View>
        </View>
        <View style={{ position: "absolute", bottom: 56, left: 56, right: 56, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 0.5, borderTopColor: "#33405C", paddingTop: 14 }}>
          <View>
            <Text style={{ fontSize: 8, color: "#A9B2C3" }}>Periodo analizado</Text>
            <Text style={{ fontSize: 10, marginTop: 2 }}>
              {fmtDate(audit.period_start)} – {fmtDate(audit.period_end)}
            </Text>
          </View>
          <View>
            <Text style={{ fontSize: 8, color: "#A9B2C3" }}>Fecha del informe</Text>
            <Text style={{ fontSize: 10, marginTop: 2 }}>{fmtDate(report.created_at, { day: "numeric", month: "long", year: "numeric" })}</Text>
          </View>
          {isDemo && (
            <View>
              <Text style={{ fontSize: 8, color: C.lime }}>DATOS DE DEMOSTRACIÓN</Text>
              <Text style={{ fontSize: 8, color: "#A9B2C3", marginTop: 2 }}>Marca y cifras ficticias</Text>
            </View>
          )}
        </View>
      </Page>

      <Page size="A4" style={st.page}>
        <Chrome brand={brand.name} title={audit.title} />

        {/* 2. Datos de la empresa */}
        <Section n={1} title="Datos de la empresa" breakBefore={false}>
          <View style={[st.card, { flexDirection: "row", flexWrap: "wrap" }]}>
            {(
              [
                ["Empresa", brand.name],
                ["Sector", brand.sector],
                ["Web", brand.website || "—"],
                ["Ubicación", brand.location],
                ["Objetivo principal", brand.goal],
                ["Redes analizadas", profiles.map((p) => NETWORK_LABELS[p.network]).join(", ")],
              ] as const
            ).map(([k, v]) => (
              <View key={k} style={{ width: "33.3%", marginBottom: 8 }}>
                <Text style={st.small}>{k}</Text>
                <Text style={{ fontSize: 9.5, color: C.ink, fontWeight: 500 }}>{v}</Text>
              </View>
            ))}
            <View style={{ width: "100%", marginTop: 4 }}>
              <Text style={st.small}>Descripción</Text>
              <Text style={{ fontSize: 9 }}>{brand.description}</Text>
            </View>
            <View style={{ width: "100%", marginTop: 6 }}>
              <Text style={st.small}>Público objetivo</Text>
              <Text style={{ fontSize: 9 }}>{brand.audience}</Text>
            </View>
          </View>
          <View style={[st.tr, { borderBottomColor: C.ink }]}>
            {["Red", "Usuario", "Seguidores", "Publ./sem.", "Engagement", "Origen"].map((h, i) => (
              <Text key={h} style={[st.th, { width: ["14%", "26%", "16%", "14%", "16%", "14%"][i], textAlign: i >= 2 && i <= 4 ? "right" : "left" }]}>
                {h}
              </Text>
            ))}
          </View>
          {profiles.map((p) => {
            const s = stats.find((x) => x.network === p.network);
            return (
              <View key={p.id} style={st.tr} wrap={false}>
                <Text style={[st.td, { width: "14%" }]}>{NETWORK_LABELS[p.network]}</Text>
                <Text style={[st.td, { width: "26%" }]}>{p.username}</Text>
                <Text style={[st.td, { width: "16%", textAlign: "right" }]}>{fmtNumber(p.followers)}</Text>
                <Text style={[st.td, { width: "14%", textAlign: "right" }]}>{p.posts_per_week ?? "—"}</Text>
                <Text style={[st.td, { width: "16%", textAlign: "right" }]}>{fmtPct(s?.engagementRate, 2)}</Text>
                <Text style={[st.td, { width: "14%", color: C.muted }]}>{SOURCE_SHORT[p.source]}</Text>
              </View>
            );
          })}
          <Text style={[st.small, { marginTop: 5 }]}>Engagement calculado: interacciones / publicaciones / seguidores, a partir de las métricas aportadas.</Text>
        </Section>

        {/* 3-4. Resumen ejecutivo y puntuación global */}
        <Section n={2} title="Resumen ejecutivo">
          <View style={{ flexDirection: "row", gap: 18, marginBottom: 14 }}>
            <ScoreCircle score={result.global_score} size={110} />
            <View style={{ flex: 1 }}>
              <Text style={st.h3}>Puntuación global: {result.global_score ?? "—"}/100 · {lvl.label}</Text>
              <Text style={st.p}>{result.executive_summary}</Text>
            </View>
          </View>
          <Text style={st.h2}>Puntuación por categoría</Text>
          <View style={st.card}>
            {result.categories.map((c) => (
              <View key={c.key} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 4 }} wrap={false}>
                <Text style={{ width: 170, fontSize: 9, color: C.ink }}>{CATEGORY_LABELS[c.key]}</Text>
                <Bar value={c.score} width={190} />
                <Text style={{ width: 50, textAlign: "right", fontSize: 9, fontWeight: 600, color: C.ink }}>{c.score ?? "—"}</Text>
                <Text style={{ flex: 1, textAlign: "right", fontSize: 7.5, color: C.muted }}>
                  {c.score === null ? "Datos insuficientes" : `Prioridad ${PRIORITY_LABELS[c.priority].toLowerCase()} · peso ${CATEGORY_WEIGHTS[c.key]} %`}
                </Text>
              </View>
            ))}
          </View>
          {result.warnings.length > 0 && (
            <View style={[st.card, { backgroundColor: "#FDF4E1", borderColor: "#F0DDB0" }]} wrap={false}>
              <Text style={st.h3}>Limitaciones del análisis</Text>
              <Bullets items={result.warnings} color={C.warn} />
            </View>
          )}
        </Section>

        {/* 5. Análisis por categorías */}
        <Section n={3} title="Análisis por categorías">
          {result.categories.map((c) => (
            <View key={c.key} style={st.card} wrap={false}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <Text style={[st.h2, { marginBottom: 0 }]}>{CATEGORY_LABELS[c.key]}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={[st.badge, { backgroundColor: c.priority === "alta" ? "#FCECEC" : c.priority === "media" ? "#FDF4E1" : "#EEFBDD", color: c.priority === "alta" ? C.danger : c.priority === "media" ? C.warn : C.limeInk }]}>
                    {c.score === null ? "DATOS INSUFICIENTES" : `PRIORIDAD ${PRIORITY_LABELS[c.priority].toUpperCase()}`}
                  </Text>
                  <Text style={{ fontSize: 14, fontWeight: 700, color: scoreHex(c.score) }}>{c.score ?? "—"}</Text>
                </View>
              </View>
              <Text style={st.p}>{c.diagnosis}</Text>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[st.small, { fontWeight: 600, marginBottom: 3 }]}>POSITIVO</Text>
                  <Bullets items={c.positives.slice(0, 4)} color={C.limeStrong} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[st.small, { fontWeight: 600, marginBottom: 3 }]}>PROBLEMAS</Text>
                  <Bullets items={c.problems.slice(0, 4)} color={C.danger} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[st.small, { fontWeight: 600, marginBottom: 3 }]}>RECOMENDACIONES</Text>
                  <Bullets items={c.recommendations.slice(0, 4)} />
                </View>
              </View>
            </View>
          ))}
        </Section>

        {/* 6. Contenidos */}
        <Section n={4} title="Análisis de contenidos">
          {ca ? (
            <>
              <Text style={st.p}>Basado en {ca.post_count} publicaciones registradas.</Text>
              <View style={st.card} wrap={false}>
                <Text style={st.h3}>Pilares de contenido</Text>
                {ca.pillars.map((p) => (
                  <View key={p.name} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 3 }}>
                    <Text style={{ width: 140, fontSize: 9 }}>{p.name}</Text>
                    <Bar value={p.share} color={C.ink} width={220} />
                    <Text style={{ width: 50, textAlign: "right", fontSize: 9 }}>{p.share} %</Text>
                  </View>
                ))}
                {ca.themes.length > 0 && <Text style={[st.small, { marginTop: 6 }]}>Temáticas predominantes: {ca.themes.join(" · ")}</Text>}
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={[st.card, { flex: 1 }]}>
                  <Text style={st.h3}>Calidad del mensaje</Text>
                  <Text style={{ fontSize: 9 }}>{ca.message_quality}</Text>
                </View>
                <View style={[st.card, { flex: 1 }]}>
                  <Text style={st.h3}>Coherencia con el público</Text>
                  <Text style={{ fontSize: 9 }}>{ca.audience_fit}</Text>
                </View>
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={[st.card, { flex: 1 }]}>
                  <Text style={st.h3}>Carencias</Text>
                  <Bullets items={ca.gaps} color={C.danger} />
                </View>
                <View style={[st.card, { flex: 1 }]}>
                  <Text style={st.h3}>Recomendaciones editoriales</Text>
                  <Bullets items={ca.recommendations} />
                </View>
              </View>
            </>
          ) : (
            <Text style={st.p}>No se registraron publicaciones para esta auditoría; el análisis de contenidos no está disponible.</Text>
          )}
        </Section>

        {/* 7. Competidores */}
        <Section n={5} title="Comparativa de competidores">
          {competitors.length ? (
            <>
              <View style={[st.tr, { borderBottomColor: C.ink }]}>
                {["Marca", "Red", "Seguidores", "Publ./sem.", "Engagement", "Formatos"].map((h, i) => (
                  <Text key={h} style={[st.th, { width: ["26%", "12%", "14%", "12%", "13%", "23%"][i], textAlign: i >= 2 && i <= 4 ? "right" : "left" }]}>
                    {h}
                  </Text>
                ))}
              </View>
              {[...new Set(competitors.map((c) => c.network))].map((n) => {
                const p = profiles.find((x) => x.network === n);
                const s = stats.find((x) => x.network === n);
                if (!p) return null;
                return (
                  <View key={`b-${n}`} style={[st.tr, { backgroundColor: "#F4FCE9" }]} wrap={false}>
                    <Text style={[st.td, { width: "26%", fontWeight: 600 }]}>{brand.name}</Text>
                    <Text style={[st.td, { width: "12%" }]}>{NETWORK_LABELS[n]}</Text>
                    <Text style={[st.td, { width: "14%", textAlign: "right" }]}>{fmtNumber(p.followers)}</Text>
                    <Text style={[st.td, { width: "12%", textAlign: "right" }]}>{p.posts_per_week ?? "—"}</Text>
                    <Text style={[st.td, { width: "13%", textAlign: "right" }]}>{fmtPct(s?.engagementRate, 2)}</Text>
                    <Text style={[st.td, { width: "23%", color: C.muted }]}>—</Text>
                  </View>
                );
              })}
              {competitors.map((c) => (
                <View key={c.id} style={st.tr} wrap={false}>
                  <Text style={[st.td, { width: "26%" }]}>{c.name}</Text>
                  <Text style={[st.td, { width: "12%" }]}>{NETWORK_LABELS[c.network]}</Text>
                  <Text style={[st.td, { width: "14%", textAlign: "right" }]}>{fmtNumber(c.followers)}</Text>
                  <Text style={[st.td, { width: "12%", textAlign: "right" }]}>{c.posts_per_week ?? "—"}</Text>
                  <Text style={[st.td, { width: "13%", textAlign: "right" }]}>{fmtPct(c.engagement_rate, 2)}</Text>
                  <Text style={[st.td, { width: "23%", fontSize: 7.5 }]}>{c.formats.map((f) => FORMAT_LABELS[f]).join(", ") || "—"}</Text>
                </View>
              ))}
              <Text style={[st.small, { marginTop: 5, marginBottom: 12 }]}>Datos de competidores introducidos manualmente; los valores no informados no se estiman.</Text>
              {result.competitor_insights.map((ci) => (
                <View key={ci.competitor} style={st.card} wrap={false}>
                  <Text style={st.h3}>{ci.competitor}</Text>
                  <View style={{ flexDirection: "row", gap: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[st.small, { fontWeight: 600, marginBottom: 2 }]}>FORTALEZAS</Text>
                      <Bullets items={ci.strengths} color={C.limeStrong} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[st.small, { fontWeight: 600, marginBottom: 2 }]}>DEBILIDADES</Text>
                      <Bullets items={ci.weaknesses} color={C.danger} />
                    </View>
                  </View>
                  {ci.takeaway ? <Text style={{ fontSize: 9, marginTop: 6, color: C.ink }}>Aprendizaje: {ci.takeaway}</Text> : null}
                </View>
              ))}
            </>
          ) : (
            <Text style={st.p}>No se incluyeron competidores en esta auditoría.</Text>
          )}
        </Section>

        {/* 8-9. Problemas y oportunidades */}
        <Section n={6} title="Problemas detectados y oportunidades">
          <View style={st.card}>
            <Text style={st.h2}>Problemas detectados</Text>
            <Bullets items={result.key_problems} color={C.danger} />
          </View>
          <View style={st.card}>
            <Text style={st.h2}>Oportunidades de crecimiento</Text>
            <Bullets items={result.opportunities} color={C.limeStrong} />
          </View>
        </Section>

        {/* 10. Plan */}
        <Section n={7} title="Plan de acción de 30 días">
          {plan ? (
            <>
              <Text style={st.p}>
                Del {fmtDate(plan.start_date)} al {fmtDate(addDays(plan.start_date, 29))}.
              </Text>
              <View style={{ flexDirection: "row", gap: 10 }} wrap={false}>
                <View style={[st.card, { flex: 1 }]}>
                  <Text style={st.h3}>Objetivos</Text>
                  <Bullets items={plan.objectives} color={C.limeStrong} />
                </View>
                <View style={[st.card, { flex: 1 }]}>
                  <Text style={st.h3}>Indicadores a medir</Text>
                  <Bullets items={plan.kpis.map((k) => `${k.name}: ${k.target}`)} />
                </View>
              </View>
              {[1, 2, 3, 4].map((w) => (
                <View key={w} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: C.ink, paddingBottom: 3, marginBottom: 2 }} wrap={false}>
                    <Text style={{ fontSize: 10, fontWeight: 600, color: C.ink }}>Semana {w}</Text>
                    <Text style={st.small}>{plan.weekly_focus.find((f) => f.week === w)?.focus}</Text>
                  </View>
                  {items
                    .filter((i) => i.week === w)
                    .map((i) => (
                      <View key={i.id} style={[st.tr, { paddingVertical: 2 }]} wrap={false}>
                        <View style={{ width: "58%", padding: 4 }}>
                          <Text style={{ fontSize: 9, fontWeight: 600, color: C.ink }}>{i.title}</Text>
                          <Text style={{ fontSize: 8 }}>{i.description}</Text>
                          <Text style={{ fontSize: 7.5, color: C.muted, marginTop: 1 }}>Resultado esperado: {i.expected_result}</Text>
                        </View>
                        <Text style={[st.td, { width: "16%", fontSize: 7.5 }]}>{ACTION_CATEGORY_LABELS[i.category] ?? i.category}</Text>
                        <Text style={[st.td, { width: "12%", fontSize: 7.5 }]}>{PRIORITY_LABELS[i.priority]}</Text>
                        <Text style={[st.td, { width: "14%", fontSize: 7.5, textAlign: "right" }]}>{fmtDate(i.due_date, { day: "numeric", month: "short" })}</Text>
                      </View>
                    ))}
                </View>
              ))}
            </>
          ) : (
            <Text style={st.p}>No hay plan de acción asociado.</Text>
          )}
        </Section>

        {/* 11. Conclusiones */}
        <Section n={8} title="Conclusiones">
          <Text style={[st.p, { fontSize: 10.5, lineHeight: 1.6 }]}>{result.conclusions}</Text>
          <View style={[st.card, { marginTop: 18, backgroundColor: C.bg }]} wrap={false}>
            <Text style={st.h3}>Nota metodológica</Text>
            <Text style={{ fontSize: 8.5 }}>
              Las puntuaciones se calculan con un motor de reglas de criterios documentados (0-100 por categoría). Las categorías sin datos suficientes se excluyen de la media ponderada. Los textos cualitativos proceden de: {NARRATIVE_LABELS[result.narrative_source].toLowerCase()}
              {result.model ? ` (${result.model})` : ""}. Las cifras proceden de los datos introducidos o importados por el usuario; no se han incorporado datos externos ni estimaciones no indicadas.
            </Text>
            {isDemo && <Text style={{ fontSize: 8.5, marginTop: 4, color: C.warn }}>Este informe usa datos ficticios de demostración.</Text>}
          </View>
        </Section>
      </Page>
    </Document>
  );
}

export async function renderReportPdf(report: Report): Promise<Blob> {
  registerFonts();
  return pdf(<ReportDocument report={report} />).toBlob();
}
