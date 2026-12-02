# Social Media Auditor

Aplicación web para auditar la presencia en redes sociales de una marca: recoge los datos de sus perfiles, métricas, publicaciones y competidores, calcula una puntuación por categorías con criterios documentados, genera un plan de acción de 30 días y exporta un informe PDF para el cliente.

Incluye un **modo demo** con la marca ficticia *NOVA Studio* que funciona sin cuenta, sin base de datos y sin clave de IA.

---

## Funcionalidades

| Área | Qué hace |
| --- | --- |
| **Dashboard** | Auditorías realizadas, puntuación media, evolución temporal, prioridades, últimas auditorías e informes. Estado vacío guiado. |
| **Asistente de auditoría** (5 pasos) | Marca → redes sociales (Instagram, TikTok, Facebook, LinkedIn, YouTube, X) → hasta 5 competidores → métricas (manual o CSV) → confirmación. Validación con Zod por paso y guardado como borrador. |
| **Motor de análisis** | 8 categorías puntuadas de 0 a 100 con criterios explícitos, puntuación global ponderada, diagnóstico, aspectos positivos, problemas, recomendaciones y prioridad. Ver [`docs/SCORING.md`](docs/SCORING.md). |
| **Análisis de contenido** | Publicaciones con imagen, texto, formato, categoría, fecha y métricas. Pilares, temáticas, carencias, calidad del mensaje y recomendaciones editoriales. |
| **Competencia** | Gráficos comparativos, tabla de posicionamiento con origen de cada dato y matriz de formatos. |
| **Plan de 30 días** | Objetivos, acciones semanales con prioridad, fecha y resultado esperado, tipos de contenido, KPI. Cada acción puede estar pendiente, en curso o completada. |
| **Informes** | PDF editorial (portada, empresa, resumen, categorías, contenido, competencia, problemas, plan, conclusiones), histórico de informes, edición y reanálisis de auditorías, comparación entre auditorías de distintas fechas. |

### Integridad de los datos

- Cada dato muestra su **origen**: introducido, importado (CSV), integración, calculado, estimado, demo o generado por IA.
- La puntuación la calcula siempre el **motor de reglas**, de forma determinista. La IA solo redacta texto (diagnósticos, resumen, plan) a partir de esas cifras y nunca modifica puntuaciones.
- Si no hay datos suficientes para una categoría, se muestra **«Datos insuficientes»** y la categoría no cuenta en la media. No se estiman métricas que no se han aportado.
- No hay integraciones directas con las API de las redes sociales: los datos se introducen o se importan por CSV exportado de las estadísticas nativas. La aplicación no simula conexiones que no existen.

---

## Tecnologías

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · componentes estilo shadcn/ui sobre Radix · Lucide · Supabase (Auth, Postgres, RLS) · Recharts · Zod · Anthropic Claude API (`@anthropic-ai/sdk`) · `@react-pdf/renderer` · Vercel.

---

## Instalación local

Requisitos: Node.js 20 o superior.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Abre <http://localhost:3000> y pulsa **«Explorar con NOVA Studio (demo)»**. Sin variables de entorno, la aplicación funciona completa en modo demo: los datos se guardan en el `localStorage` del navegador y el análisis lo hace el motor de reglas.

Scripts disponibles:

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Comprobación de tipos |
| `npm test` | Pruebas del motor de puntuación y del importador CSV |

Para generar el PDF de demostración desde la línea de comandos (útil al ajustar el diseño del informe):

```bash
npx tsx --tsconfig scripts/tsconfig.json scripts/render-demo-pdf.tsx informe-demo.pdf
```

---

## Variables de entorno

| Variable | Ámbito | Obligatoria | Descripción |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | Servidor | No | Activa el análisis con IA. Solo se lee en las rutas `/api/ai/*`; **nunca** le pongas el prefijo `NEXT_PUBLIC_`. |
| `ANTHROPIC_MODEL` | Servidor | No | Modelo de Claude. Por defecto `claude-opus-5-5`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Público | No* | URL del proyecto Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Público | No* | Clave anónima (pública) de Supabase. La seguridad la garantizan las políticas RLS. |
| `ALLOW_AI_IN_DEMO` | Servidor | No | `true` permite que el modo demo use la IA real cuando Supabase está configurado. Por defecto `false`. |

\* Sin Supabase la aplicación funciona únicamente en modo demo (sin cuentas).

---

## Configuración de Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, ejecuta el contenido de [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Con la CLI puedes usar `supabase db push` en su lugar. La migración crea:
   - Las tablas `users`, `brands`, `audits`, `social_profiles`, `competitors`, `metrics`, `posts`, `audit_results`, `action_plans`, `action_items` y `reports`.
   - Restricciones `check` (rangos de puntuación, estados, redes válidas) y un trigger que limita los competidores a 5 por auditoría.
   - Un trigger `handle_new_user` que crea la fila de `public.users` al registrarse.
   - **RLS activado en todas las tablas**: cada usuario solo puede leer y escribir sus propias marcas y todo lo que cuelga de ellas.
3. En **Authentication → Providers**, deja activado *Email*. Si mantienes la confirmación por correo, en **Authentication → URL Configuration** pon como *Site URL* la URL de tu despliegue.
4. Copia en `.env.local` la *Project URL* y la *anon public key* (**Project Settings → API**).

Con Supabase configurado, la página de inicio ofrece registro e inicio de sesión. El modo demo sigue disponible y sus datos siguen guardándose solo en el navegador.

---

## Configuración de Anthropic (Claude)

1. Crea una clave en [console.anthropic.com](https://console.anthropic.com) y añádela como `ANTHROPIC_API_KEY` en el servidor.
2. Reinicia la aplicación. En **Ajustes** aparecerá el estado «IA disponible».

### Cómo se usa la IA

- Hay **seis tareas independientes**, cada una con su propio prompt y su propio esquema JSON validado con Zod: identidad y perfiles, rendimiento, competencia, contenido, resumen ejecutivo y plan de acción. Todas están en `src/lib/ai/prompts.ts` y `src/lib/ai/schemas.ts`.
- Las peticiones salen solo del servidor (`src/lib/ai/claude.ts`, marcado `server-only`), con salida estructurada y límites de tokens por tarea.
- Si una respuesta falla, viene incompleta o no cumple el esquema, se conserva el texto del motor de reglas para esa sección y la auditoría muestra un aviso. La auditoría nunca se queda a medias.
- Las puntuaciones siempre proceden del motor de reglas. El modelo recibe las cifras ya calculadas y tiene instrucciones explícitas de no inventar datos.

### Control de acceso

| Situación | ¿Se usa la IA? |
| --- | --- |
| Supabase configurado y usuario con sesión | Sí |
| Supabase configurado y modo demo | Solo si `ALLOW_AI_IN_DEMO=true` |
| Sin Supabase (instalación local) | Sí, si hay `ANTHROPIC_API_KEY` |

> **Importante:** si despliegas públicamente **sin Supabase** pero con `ANTHROPIC_API_KEY`, cualquier visitante podrá consumir tu clave. En producción configura Supabase, o no definas la clave.

---

## Despliegue en Vercel

1. Sube el repositorio a GitHub, GitLab o Bitbucket e impórtalo en [vercel.com/new](https://vercel.com/new). El framework se detecta automáticamente: Next.js, `npm run build`.
2. En **Settings → Environment Variables**, añade las variables de la tabla anterior para *Production* (y *Preview* si lo necesitas).
3. Despliega. Después, añade la URL de producción como *Site URL* en Supabase (Authentication → URL Configuration).
4. Las rutas `/api/ai/*` usan el runtime de Node.js con `maxDuration` ampliado. Si tu plan de Vercel limita la duración de las funciones, el análisis devolverá el texto del motor de reglas con un aviso cuando se agote el tiempo.

---

## Importación de métricas por CSV

En el paso 4 del asistente puedes descargar una plantilla. Formato:

```csv
red,alcance,impresiones,interacciones,me_gusta,comentarios,compartidos,guardados,visualizaciones,clics,seguidores_ganados,publicaciones
instagram,61200,98400,,2310,162,118,540,41200,386,214,13
```

- Separador `,` o `;`. Admite números con formato español (`12.400`, `2,5`).
- Las columnas desconocidas se ignoran y se informa de ellas.
- Las filas de redes no seleccionadas se descartan con un aviso.
- Los valores importados se marcan con el origen «Importado».

---

## Estructura

```
src/
  app/                  Rutas (landing, login, registro y app en (app)/)
    api/ai/             Endpoints de IA (servidor)
  components/           UI, gráficos, asistente, vistas de auditoría, PDF
  lib/
    scoring/            Motor de puntuación: criterios, referencias, estadísticas (+ tests)
    ai/                 Prompts, esquemas, cliente Claude, control de acceso, pipeline
    data/               DataStore: LocalStore (demo) y SupabaseStore; dataset demo
    supabase/           Clientes de navegador y servidor
supabase/migrations/    Esquema SQL con RLS
docs/SCORING.md         Metodología de puntuación
scripts/                Utilidades (render del PDF demo)
```

---

## Modo demo

- Se activa desde la portada y no necesita cuenta. Un aviso permanente indica que los datos son ficticios.
- *NOVA Studio* tiene 3 perfiles (Instagram, LinkedIn, TikTok), 3 competidores marcados como «(ficticio)», 21 publicaciones, dos auditorías (septiembre y noviembre de 2026, para probar la comparación), un plan de acción en curso y un informe generado.
- Los datos viven en el `localStorage` del navegador. Puedes restablecerlos desde **Ajustes**.
