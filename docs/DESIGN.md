# DESIGN (CP2 — antes de cerrar UI/video)

## Benchmark
- App referencia: **Farmaenlace "Farmacéutico Virtual"** (Connect atVentures, 8 oct 2026) · capturas en `docs/benchmark/` (`farma-demo-390.png`, `farma-demo-1440.png`; estado anterior de Rumichaca en `rumi-old-390.png`, `rumi-old-1440.png`).
- Qué adoptamos: paleta con identidad y origen claro, tipografía self-hosted con carácter, jerarquía tipográfica nítida, superficies cálidas en vez de gris/blanco genérico, componentes de dominio propios en lugar de tarjetas genéricas, badge fijo `Demo · datos simulados`, contraste WCAG AA (≥4.5:1) y toques ≥44 px en móvil.
- Qué descartamos: estética retail naranja/magenta, burbujas de chat, botones pill de voz y enfoque conversacional abierto.

## Intake real
- Formato real del usuario: factura comercial en **PDF, JPG o PNG** (nunca solo textarea crudo pegado).
- Flujo: subir archivo (`PDF/JPG/PNG`) → `POST /api/extract` (PDF: Workers AI `toMarkdown` + extractor `@cf/mistralai/mistral-small-3.1-24b-instruct`; imagen: modelo de visión `@cf/mistralai/mistral-small-3.1-24b-instruct`, ver `docs/SPIKE-AI.md`) → campos editables (`StepReview`: visor documental + formulario de factura y líneas) → confirmar con **Hacer pre-vuelo**.
- Datos de muestra en `web/public/samples/` (sintéticos): `factura-resinas-andinas.pdf` (PDF), `factura-foto-envases.jpg` (foto JPG), `factura-trampa.pdf` (trampa) + botón **Generar factura de ejemplo**.

## Estilo
- Concepto: el **Puente de Rumichaca** (puente de piedra Ipiales CO ↔ Tulcán EC). Herramienta seria de pyme/fintech con tono de documento contable y aduanero confiable.
- Logo y favicon: SVG inline propio con arco de puente de piedra y dovelas en `#1F4D3F` sobre `#F5F2EC` + wordmark `Rumichaca` en semibold.
- Componentes clave: `StepUpload` (dropzone + galería de muestras reales + "Generar factura de ejemplo"), `StepReview` (visor documental `<img>`/`<embed>` + tabla de líneas editable), `StepPreflight` (resumen ISD sin exención, tabla líneas e ISD, comparador de rutas, checklist expediente), `StepDecision` (confirmación sin mover dinero + paquete JSON).
- Prohibido: gradientes morados/neón/índigo genéricos, emojis como íconos, glassmorphism, tarjetas idénticas en grilla uniforme con sombras iguales, hero de marketing, iconos de chispa "AI", copy genérico de relleno.
- Términos obligatorios (`COPY.md`): `pre-vuelo`, `expediente`, `ruta`, `SIN FUENTE: no calculo`, `"el modelo lee, el código decide"`, `"sin exención"`, `diferencia vs. 5% plano`.
- Advertencias visibles: `"ISD calculado sin exención de $1.446/quincena (no verificado con contador)."`, `"Esta aplicación nunca mueve dinero."`, `"Empresas, NIT/RUC y facturas son datos simulados."`, `Fintech (SIMULADA)`.

### Paleta (tokens CSS)
| Token | Hex | Origen | Uso |
|---|---|---|---|
| `--bg` | `#F5F2EC` | papel cálido | fondo principal de la aplicación |
| `--surface` | `#FFFFFF` | hoja contable | tarjetas de datos, tablas, formularios |
| `--surface-2` | `#EFEAE1` | piedra clara | encabezados de tabla, dropzone en reposo, bandas secundarias |
| `--ink` | `#1C211F` | tinta grafito | texto principal y cifras |
| `--muted` | `#5A615D` | pizarra neutra (≥4.5:1) | texto secundario, fuentes y citas |
| `--line` | `#DDD6CA` | borde piedra | bordes `1px` en lugar de sombras |
| `--primary` | `#1F4D3F` | verde páramo | botones primarios, paso activo, enlaces activos (`#FFFFFF`) |
| `--primary-strong` | `#163A30` | páramo profundo | hover/active de botones primarios |
| `--primary-soft` | `#E7F0EC` | derivado suave | fondo sutil de selección / estado activo |
| `--accent` | `#A4532B` | piedra / terracota | detalles y borde de selección (nunca texto chico) |
| `--ok` / `--ok-bg` / `--ok-line` | `#2F6B3A` / `#EBF5ED` / `#C1DFC7` | semaforización aduanera | `LISTADA`, `READY`, ítem completo |
| `--warn` / `--warn-bg` / `--warn-line` | `#8A5A00` / `#FBF1D9` / `#E8D19A` | semaforización aduanera | `PROPUESTA`, `NEEDS_INPUT`, ítem pendiente |
| `--block` / `--block-bg` / `--block-line` | `#9B2C1F` / `#F8E3DE` / `#E5B5AA` | semaforización aduanera | `BLOCKED`, `CONFLICTO`, `SIN FUENTE`, faltante |
| `--sim-bg` / `--sim-line` / `--sim-ink` | `#E9E4D8` / `#8F8676` (`dashed`) / `#1C211F` | sello papel timbrado | etiquetas `SIMULADA` y `Demo · datos simulados` |

### Tipografía, forma y espaciado
| Propiedad | Valor | Detalle |
|---|---|---|
| Familias | `IBM Plex Sans` (400–700) · `IBM Plex Mono` (400–600) | Self-hosted `@fontsource` (subconjunto `latin`, sin CDN); `mono` en montos, NIT/RUC, HS y hashes |
| Tamaños base | `16px` desktop · `17px` móvil | `font-variant-numeric: tabular-nums`; montos alineados a la derecha |
| Radios | `10px` paneles · `8px` inputs/botones · `6px` badges | Bordes `1px solid var(--line)` (sombra suave solo en hover/drag del dropzone) |
| Espaciado | `4 / 8 / 12 / 16 / 24 / 32 / 48` px | Escala en múltiplos de 4 px |

## Estados y móvil
- Vacío: dropzone en reposo + botón **Generar factura de ejemplo** + galería de muestras reales (`web/public/samples/`).
- Cargando: indicador de progreso durante extracción en `POST /api/extract` y cálculo de pre-vuelo.
- Error / fallo cerrado: mensajes accionables para `EXTRACTION_FAILED`, `BLOCKED`, `CONFLICTO`, `SIN FUENTE: no calculo` y `NEEDS_INPUT`.
- Desktop (`1440px`): contenedor máximo `1200px`; barra superior con logo SVG, navegación (`Pre-vuelo · Jurado · Deck`), badge fijo `Demo · datos simulados`, stepper horizontal (`1 Factura → 2 Revisar datos → 3 Pre-vuelo → 4 Decisión`) y paso 2 en dos columnas.
- Móvil (`390px` / `375px`): flujo principal en una columna sin scroll horizontal, stepper compacto (`Paso N de 4 · <título>`), botones principales fijos abajo en pasos 2–4 y controles táctiles ≥44 px.

## Checklist anti-"parece IA"
- [x] Comparado lado a lado contra `docs/benchmark/` (capturas guardadas en `docs/supervision/`).
- [x] Cero emojis como íconos; íconos SVG propios consistentes.
- [x] Jerarquía visual clara: 1 acción primaria por pantalla, sin tarjetas clonadas.
- [x] Intake real probado con muestra (`factura-resinas-andinas.pdf`, `factura-foto-envases.jpg`) y caso de error (`factura-trampa.pdf` → `BLOQUEADO`).
- [x] Supervisor abrió la app desplegada (`https://rumichaca-ui-v2.ericmaster.workers.dev`, `2026-11-28`) y recorrió el flujo completo (capturas en `docs/supervision/`).

## Review UX (otro proveedor, solo capturas)
- Reporte: `docs/REVIEW-UX.md` ("¿parece hecha con IA? ¿qué la haría ver profesional?").
- Último veredicto del revisor (Claude Opus 5.5, ronda 3): AJUSTAR por R3-1 (ruta simulada recomendada). R3-1..R3-9 corregidos en cfd4b73; sin ronda 4 (el supervisor revisa visualmente).

Aprobado: Eric, 2026-11-28 13:43, "se ve bien"
