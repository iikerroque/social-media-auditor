# Metodología de puntuación

La puntuación de Social Media Auditor la calcula un **motor de reglas determinista** (`src/lib/scoring/`). Con los mismos datos de entrada, el resultado es siempre el mismo. La IA no interviene en las cifras: solo redacta textos a partir de ellas.

Esta misma información se muestra dentro de la aplicación en **Metodología**, y cada categoría de una auditoría detalla los puntos obtenidos por criterio.

## Cómo se calcula

1. Cada categoría tiene una serie de **criterios**. Cada criterio vale un número máximo de puntos y la suma de máximos de una categoría es 100.
2. Un criterio solo se **evalúa** si existen los datos que necesita (columna *Requiere*). Si faltan, el criterio queda como «no evaluable»: no suma ni resta.
3. **Cobertura de la categoría** = puntos evaluables / 100.
4. **Puntuación de la categoría** = puntos obtenidos / puntos evaluables × 100, siempre que la cobertura sea de al menos el **50 %**. Por debajo, la categoría se muestra como **«Datos insuficientes»** y no se le asigna número.
5. **Puntuación global** = media ponderada de las categorías con puntuación, usando los pesos de la tabla siguiente y renormalizando sobre las categorías puntuadas.
6. **Cobertura global** = Σ peso × cobertura de cada categoría puntuada. Si es inferior al **60 %**, la puntuación global se marca como **provisional**.
7. **Prioridad** de cada categoría: menos de 50, alta; de 50 a 74, media; 75 o más, baja.

| Categoría | Peso |
| --- | ---: |
| Identidad y posicionamiento | 12 |
| Optimización de perfiles | 12 |
| Estrategia de contenidos | 15 |
| Frecuencia y consistencia | 12 |
| Engagement | 15 |
| Comunidad | 12 |
| Competencia | 10 |
| Oportunidades de crecimiento | 12 |

Niveles: 0-49, *crítico*; 50-74, *mejorable*; 75-100, *sólido* (ver `scoreLevel` en `src/lib/labels.ts`).

## Valores de referencia

Los umbrales están en `src/lib/scoring/benchmarks.ts`. **No son medias de mercado verificadas**, sino referencias internas explícitas para que la puntuación sea coherente y reproducible. Puedes ajustarlas a tu sector.

| Red | Frecuencia de referencia | Engagement de referencia |
| --- | --- | --- |
| Instagram | 3 / semana | 2,5 % |
| TikTok | 4 / semana | 5 % |
| Facebook | 3 / semana | 1 % |
| LinkedIn | 2 / semana | 2 % |
| YouTube | 1 / semana | 2 % |
| X | 5 / semana | 0,8 % |

## Criterios

### Identidad y posicionamiento
| ID | Criterio | Máx. | Regla |
| --- | --- | ---: | --- |
| ID1 | Propuesta de valor descrita | 20 | Descripción del negocio ≥ 120 caracteres: 20; ≥ 50: 10; menos: 0 |
| ID2 | Público objetivo definido | 15 | Descripción del público ≥ 40 caracteres: 15; ≥ 15: 8 |
| ID3 | Objetivo de marketing definido | 10 | Objetivo informado: 10 |
| ID4 | Coherencia del nombre de usuario | 20 | Todos iguales (normalizados): 20; el más común en ≥ 60 % de las redes: 12; resto: 4. Requiere ≥ 2 perfiles |
| ID5 | Biografía en todas las redes | 15 | Proporcional al % de perfiles con biografía |
| ID6 | Coherencia biografía-negocio | 20 | Proporcional al % de biografías que contienen términos relevantes de la descripción o el sector |

### Optimización de perfiles
Proporcional al % de perfiles que cumplen cada punto.

| ID | Criterio | Máx. |
| --- | --- | ---: |
| OP1 | URL del perfil informada | 10 |
| OP2 | Biografía completa (≥ 60 caracteres) | 25 |
| OP3 | Enlace en la biografía | 20 |
| OP4 | Datos de contacto visibles | 15 |
| OP5 | Foto de perfil de marca | 15 |
| OP6 | Usuario reconocible de la marca | 15 |

### Estrategia de contenidos
Requiere al menos 5 publicaciones registradas **dentro del periodo de la auditoría**.

| ID | Criterio | Máx. | Regla |
| --- | --- | ---: | --- |
| CO1 | Diversidad de formatos | 20 | ≥ 3 formatos: 20; 2: 10; 1: 0 |
| CO2 | Pilares de contenido | 20 | ≥ 4 categorías: 20; 3: 15; 2: 8; 1: 0 |
| CO3 | Equilibrio entre pilares | 15 | Pilar principal ≤ 40 %: 15; ≤ 55 %: 8 |
| CO4 | Peso del contenido promocional | 15 | ≤ 30 %: 15; ≤ 45 %: 8 |
| CO5 | Desarrollo del mensaje | 15 | Longitud media ≥ 90 caracteres: 15; ≥ 50: 8 |
| CO6 | Llamadas a la acción | 15 | ≥ 40 % con CTA reconocible: 15; ≥ 20 %: 8 |

### Frecuencia y consistencia
| ID | Criterio | Máx. | Regla |
| --- | --- | ---: | --- |
| FR1 | Frecuencia frente a la referencia | 60 | Media por red de min(frecuencia / referencia, 1) × 60 |
| FR2 | Regularidad | 25 | Coeficiente de variación de los días entre publicaciones: < 0,6: 25; < 1: 15; resto: 5 (≥ 5 publicaciones) |
| FR3 | Perfiles activos | 15 | % de perfiles con ≥ 1 publicación semanal × 15 |

### Engagement
| ID | Criterio | Máx. | Regla |
| --- | --- | ---: | --- |
| EN1 | Engagement frente a la referencia | 60 | Engagement = interacciones / publicaciones / seguidores × 100. Media por red de min(engagement / referencia, 1) × 60 |
| EN2 | Interacción sobre alcance | 40 | Interacciones / alcance: ≥ 5 %: 40; ≥ 2,5 %: 25; > 0: 10 |

### Comunidad
| ID | Criterio | Máx. | Regla |
| --- | --- | ---: | --- |
| CM1 | Crecimiento de seguidores | 40 | Ganados / seguidores: ≥ 3 %: 40; ≥ 1,5 %: 28; ≥ 0,5 %: 15; > 0: 8 |
| CM2 | Conversación | 30 | Comentarios / interacciones: ≥ 6 %: 30; ≥ 3 %: 18; > 0: 8 |
| CM3 | Amplificación | 30 | (Compartidos + guardados) / interacciones: ≥ 15 %: 30; ≥ 7 %: 18; > 0: 8 |

### Competencia
La marca se compara **en la misma red** que cada competidor; se usa la mediana de los ratios.

| ID | Criterio | Máx. | Regla |
| --- | --- | ---: | --- |
| CP1 | Seguidores | 35 | Ratio ≥ 1: 35; ≥ 0,5: 20; resto: 8 |
| CP2 | Frecuencia | 30 | Ratio ≥ 1: 30; ≥ 0,7: 18; resto: 6 |
| CP3 | Engagement | 35 | Ratio ≥ 1: 35; ≥ 0,7: 20; resto: 8 |

### Oportunidades de crecimiento
| ID | Criterio | Máx. | Regla |
| --- | --- | ---: | --- |
| OP_A | Presencia multicanal | 20 | Redes activas ≥ 3: 20; 2: 12; 1: 5 |
| OP_B | Aprovechamiento del vídeo corto | 25 | % reel o vídeo ≥ 30 %: 25; > 0: 12. Sin publicaciones: perfil activo en TikTok o YouTube = 12 |
| OP_C | Tráfico hacia la web | 25 | Clics / alcance ≥ 1,5 %: 25; ≥ 0,5 %: 14; > 0: 6 |
| OP_D | Crecimiento en todas las redes | 15 | Todas ganan seguidores: 15; alguna: 8; ninguna: 0 |
| OP_E | Formatos de la competencia | 15 | Formatos que usa la competencia y la marca no: 0 → 15; 1 → 8; ≥ 2 → 0 |

## Plan de acción

`buildPlanRules` (en `engine.ts`) convierte los problemas detectados en acciones repartidas en 4 semanas. Las categorías de prioridad alta van primero y las categorías sin datos generan acciones de recopilación de datos. Si la IA está disponible, redacta el plan respetando esas prioridades.

## Pruebas

`npm test` comprueba, entre otras cosas, que:
- la puntuación es determinista;
- la global es la media ponderada declarada;
- sin métricas no se inventan puntuaciones de engagement;
- el plan se ajusta a los 30 días;
- el importador CSV interpreta correctamente los formatos numéricos españoles.
