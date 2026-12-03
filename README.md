<p align="center">
  <img src="public/icons/icon-192.png" width="72" alt="Social Media Auditor" />
</p>

<h1 align="center">Social Media Auditor</h1>

<p align="center">
  Audita la presencia en redes sociales de una marca, obtén una puntuación objetiva por categorías,<br/>
  un plan de acción de 30 días y un informe PDF listo para entregar al cliente.
</p>

<p align="center">
  <a href="https://github.com/iikerroque/social-media-auditor/archive/refs/heads/main.zip"><b>Descargar ZIP</b></a> ·
  <a href="#instalación">Instalar</a> ·
  <a href="#cómo-se-usa">Guía de uso</a> ·
  <a href="#instalarla-como-aplicación-ios-android-windows-macos-linux">Instalar como app</a> ·
  <a href="docs/SCORING.md">Metodología</a>
</p>

---

## ¿Para qué sirve?

Social Media Auditor es una herramienta para **agencias, freelancers de marketing, community managers y empresas** que necesitan evaluar de forma profesional y repetible cómo está funcionando una marca en redes sociales.

Con ella puedes:

- **Diagnosticar** el estado de los perfiles de una marca en Instagram, TikTok, Facebook, LinkedIn, YouTube y X.
- **Puntuar** de 0 a 100 ocho áreas clave: identidad y posicionamiento, optimización de perfiles, estrategia de contenidos, frecuencia, engagement, comunidad, competencia y oportunidades de crecimiento.
- **Compararte con la competencia** (hasta 5 competidores) en seguidores, frecuencia, engagement y formatos.
- **Analizar el contenido** publicado: formatos, pilares, temáticas, carencias y calidad del mensaje.
- **Obtener un plan de acción de 30 días** con tareas semanales priorizadas que puedes marcar como pendientes, en curso o completadas.
- **Generar un informe PDF** con diseño editorial para presentar al cliente.
- **Medir la evolución** comparando auditorías de distintas fechas.

### Por qué fiarse de la puntuación

- La calcula un **motor de reglas con criterios publicados** ([`docs/SCORING.md`](docs/SCORING.md)), no la opinión de una IA. Con los mismos datos, el resultado es siempre el mismo.
- **No inventa datos.** Si falta información para evaluar un área, se muestra «Datos insuficientes» en lugar de un número.
- Cada dato indica **de dónde viene**: introducido a mano, importado por CSV, calculado, demo o redactado por IA.
- La **IA (Claude) es opcional**: si la activas, redacta diagnósticos y recomendaciones más ricos, pero nunca cambia las cifras.

---

## Pruébala sin instalar nada

La aplicación incluye un **modo demo** con la marca ficticia *NOVA Studio* (un estudio de interiorismo de Valencia), con tres redes, tres competidores ficticios, publicaciones, dos auditorías, un plan en curso y un informe. No necesitas cuenta, base de datos ni clave de IA: arráncala ([ver Instalación](#instalación)) y pulsa **«Explorar con NOVA Studio (demo)»**.

---

## Cómo se usa

### 1. Entra en la aplicación
- **Modo demo:** pulsa *Explorar con NOVA Studio (demo)* en la portada. Los datos se guardan solo en tu navegador.
- **Con cuenta** (si se ha configurado Supabase): regístrate con tu email y contraseña. Tus auditorías se guardan en la nube y solo tú puedes verlas.

### 2. Crea una auditoría (asistente de 5 pasos)
Pulsa **Nueva auditoría**:

1. **Marca:** nombre, sector, web, ubicación, descripción del negocio, público objetivo, objetivo de marketing y periodo que vas a analizar.
2. **Redes sociales:** marca las redes en las que está la marca y rellena usuario, seguidores, frecuencia de publicación y biografía. Indica si el perfil tiene enlace, datos de contacto y foto de marca.
3. **Competidores** (opcional, hasta 5): nombre, red principal, seguidores, frecuencia, engagement si lo conoces, formatos, fortalezas y debilidades.
4. **Métricas** (opcional): alcance, impresiones, me gusta, comentarios, compartidos, guardados, clics, seguidores ganados… Puedes escribirlas o **importar un CSV** exportado de las estadísticas de cada red (hay una plantilla descargable).
5. **Confirmación:** revisa el resumen y pulsa **Iniciar auditoría**.

Puedes **guardar como borrador** en cualquier paso y continuar después.

### 3. Registra publicaciones (opcional, recomendado)
En **Contenido**, añade publicaciones de la marca con su imagen, texto, red, formato, categoría, fecha y métricas. Con al menos 5 publicaciones dentro del periodo de la auditoría se evalúa la estrategia de contenidos.

### 4. Revisa los resultados
La auditoría se organiza en pestañas:

| Pestaña | Qué verás |
| --- | --- |
| **Resumen** | Puntuación global, resumen ejecutivo, gráfico por categoría, problemas, oportunidades y conclusiones. |
| **Categorías** | Las 8 categorías con puntuación, diagnóstico, aspectos positivos, problemas, recomendaciones, prioridad y los puntos obtenidos en cada criterio. |
| **Contenido** | Formatos, pilares, temáticas, interacciones por formato, carencias y recomendaciones editoriales. |
| **Competencia** | Gráficos comparativos, tabla de posicionamiento y matriz de formatos. |
| **Plan 30 días** | Objetivos, KPI y calendario semanal de acciones con su estado. |
| **Datos** | Todos los datos de entrada con su origen y los indicadores calculados. |

### 5. Ejecuta el plan de acción
En **Plan de acción** marca cada tarea como *pendiente*, *en curso* o *completada*. Puedes ver el plan por semanas o en lista y filtrarlo por prioridad o estado.

### 6. Genera el informe
Pulsa **Generar informe** en la auditoría. Verás una vista previa y podrás **descargar el PDF**. Todos los informes quedan en **Informes**.

### 7. Mide la evolución
Cuando pase el mes, usa **Editar** o **Reanalizar** con los nuevos datos, o crea una auditoría nueva. Desde **Informes → Comparar** verás la diferencia entre dos fechas, categoría por categoría.

---

## Descargar

| Opción | Cómo |
| --- | --- |
| **ZIP** | [Descargar `main.zip`](https://github.com/iikerroque/social-media-auditor/archive/refs/heads/main.zip) y descomprimirlo. |
| **Git** | `git clone https://github.com/iikerroque/social-media-auditor.git` |
| **Publicarla en internet** | [Desplegar en Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fiikerroque%2Fsocial-media-auditor) (gratis para uso personal). |

---

## Instalación

Funciona igual en **Windows, macOS y Linux**. Solo necesitas **Node.js 20 o superior**:

- **Windows / macOS:** descarga el instalador «LTS» desde [nodejs.org](https://nodejs.org).
- **Linux:** usa el gestor de paquetes de tu distribución o [nvm](https://github.com/nvm-sh/nvm).

Después, abre una terminal (en Windows, *PowerShell*) dentro de la carpeta del proyecto y ejecuta:

```bash
npm install
```

```bash
npm run build
```

```bash
npm start
```

Abre <http://localhost:3000> en el navegador. Para desarrollar con recarga automática, usa `npm run dev` en lugar de `build` + `start`.

Sin configurar nada más, la aplicación funciona completa en **modo demo**. Para tener cuentas de usuario y guardar los datos en la nube, configura Supabase. Para los textos con IA, configura Anthropic. Ambas cosas se explican más abajo.

---

## Instalarla como aplicación (iOS, Android, Windows, macOS, Linux)

Social Media Auditor es una **aplicación web instalable (PWA)**. Una vez publicada en una dirección web (por ejemplo, en Vercel), se puede instalar desde el navegador en cualquier dispositivo. Tendrá su propio icono, se abrirá en una ventana propia sin barras del navegador y se actualizará sola.

| Sistema | Cómo instalarla |
| --- | --- |
| **iPhone / iPad (iOS)** | Abre la web en **Safari** → botón *Compartir* → **Añadir a pantalla de inicio**. |
| **Android** | Abre la web en **Chrome** → menú ⋮ → **Instalar aplicación**. |
| **Windows** | Abre la web en **Edge o Chrome** → icono de instalar en la barra de direcciones (o menú → *Instalar Social Media Auditor*). Aparecerá en el menú Inicio. |
| **macOS** | **Safari** (macOS 14+): *Archivo* → **Añadir al Dock**. En **Chrome**: icono de instalar en la barra de direcciones. |
| **Linux** | **Chrome, Chromium o Edge** → icono de instalar en la barra de direcciones. Aparecerá en el lanzador de aplicaciones. |

> **Nota:** para instalarla en un móvil, la app tiene que estar publicada en internet con HTTPS (por ejemplo, con el botón de Vercel de arriba). `localhost` solo sirve en el propio ordenador.

Sobre las **tiendas de aplicaciones**: no se distribuye como app nativa en App Store, Google Play ni Microsoft Store. La versión PWA ofrece la misma funcionalidad en todos los sistemas. Si en el futuro hiciera falta, la misma aplicación web puede empaquetarse con **Capacitor** (para iOS y Android, con una cuenta de desarrollador de Apple o Google) o con **Tauri o Electron** (para escritorio).

---

## Configuración opcional

### Variables de entorno

Copia `.env.example` a `.env.local` y rellena lo que necesites:

| Variable | Ámbito | Para qué |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Servidor | Activa los textos con IA. Solo se usa en el servidor; **nunca** la publiques con el prefijo `NEXT_PUBLIC_`. |
| `ANTHROPIC_MODEL` | Servidor | Modelo de Claude. Por defecto `claude-opus-5-5`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Público | URL del proyecto Supabase (cuentas y base de datos). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Público | Clave pública de Supabase. La seguridad la garantizan las políticas RLS. |
| `ALLOW_AI_IN_DEMO` | Servidor | `true` permite que el modo demo use la IA real cuando Supabase está configurado. Por defecto `false`. |

### Supabase (cuentas y base de datos)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, ejecuta [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) (o usa `supabase db push`). La migración crea las tablas `users`, `brands`, `audits`, `social_profiles`, `competitors`, `metrics`, `posts`, `audit_results`, `action_plans`, `action_items` y `reports`, con:
   - **RLS activado en todas las tablas**: cada usuario solo accede a sus datos.
   - Restricciones de validación y un límite de 5 competidores por auditoría.
3. En **Authentication → Providers**, deja activado *Email*. En **URL Configuration**, pon como *Site URL* la dirección donde publiques la app.
4. Copia la *Project URL* y la *anon public key* (**Project Settings → API**) en tus variables de entorno.

### Anthropic (IA opcional)

1. Crea una clave en [console.anthropic.com](https://console.anthropic.com) y añádela como `ANTHROPIC_API_KEY`.
2. Reinicia la aplicación. En **Ajustes** verás «IA disponible».

La IA trabaja con **seis análisis independientes**, cada uno con su propio prompt y respuesta JSON validada: identidad, rendimiento, competencia, contenido, resumen y plan. Si una respuesta falla o llega incompleta, esa sección conserva el texto del motor de reglas y se muestra un aviso.

| Situación | ¿Usa la IA? |
| --- | --- |
| Con Supabase y sesión iniciada | Sí |
| Con Supabase en modo demo | Solo si `ALLOW_AI_IN_DEMO=true` |
| Sin Supabase (uso local) | Sí, si hay clave |

> **Importante:** si publicas la app en internet **sin Supabase** pero con `ANTHROPIC_API_KEY`, cualquier visitante podrá gastar tu clave. En producción configura Supabase, o no pongas la clave.

### Publicar en Vercel

1. Pulsa [Desplegar en Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fiikerroque%2Fsocial-media-auditor), o importa el repositorio desde [vercel.com/new](https://vercel.com/new).
2. Añade las variables de entorno en **Settings → Environment Variables**.
3. Despliega y añade la URL resultante como *Site URL* en Supabase.

---

## Importar métricas por CSV

En el paso 4 del asistente puedes descargar la plantilla:

```csv
red,alcance,impresiones,interacciones,me_gusta,comentarios,compartidos,guardados,visualizaciones,clics,seguidores_ganados,publicaciones
instagram,61200,98400,,2310,162,118,540,41200,386,214,13
```

- El separador puede ser `,` o `;`, y se admiten números con formato español (`12.400`, `2,5`).
- Las columnas desconocidas se ignoran y se informa de ellas.
- Las filas de redes no seleccionadas se descartan con un aviso.

---

## Tecnologías

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · componentes estilo shadcn/ui (Radix) · Lucide · Supabase (Auth, Postgres, RLS) · Recharts · Zod · Claude API (`@anthropic-ai/sdk`) · `@react-pdf/renderer` · PWA · Vercel.

## Para desarrolladores

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Comprobación de tipos |
| `npm test` | Pruebas del motor de puntuación y del importador CSV |

```
src/
  app/                  Rutas (portada, login, registro y la aplicación en (app)/), manifiesto PWA
    api/ai/             Endpoints de IA (solo servidor)
  components/           Interfaz, gráficos, asistente, vistas de auditoría, PDF
  lib/
    scoring/            Motor de puntuación: criterios, referencias, estadísticas (+ tests)
    ai/                 Prompts, esquemas, cliente Claude, control de acceso
    data/               Almacenamiento: navegador (demo) y Supabase; datos demo
supabase/migrations/    Esquema SQL con RLS
docs/SCORING.md         Metodología de puntuación
public/                 Iconos, service worker y página sin conexión
```

Para generar el PDF de la demo desde la terminal:

```bash
npx tsx --tsconfig scripts/tsconfig.json scripts/render-demo-pdf.tsx informe-demo.pdf
```
