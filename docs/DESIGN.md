# DESIGN.md — guía visual Rumichaca

## Referencia (Farmaenlace / SmartClub)
- Referencia visual: `/workspace/ui-v2-shots/ref/farma-demo-390.png` y `farma-demo-1440.png`; guía base `/workspace/hackathon-connect/DESIGN.md`.
- Qué adoptamos: paleta con identidad y origen claro, tipografía self-hosted con carácter, jerarquía tipográfica nítida, superficies cálidas en vez de gris/blanco genérico, componentes de dominio propios en lugar de tarjetas genéricas, badge fijo `Demo · datos simulados`, contraste WCAG AA (≥4.5:1) y toques ≥44 px en móvil.
- Qué descartamos: estética retail naranja/magenta, burbujas de chat, botones pill de voz y enfoque conversacional abierto.

## Identidad Rumichaca
- Concepto: el **Puente de Rumichaca** (puente de piedra Ipiales CO ↔ Tulcán EC). Herramienta seria de pyme/fintech con tono de documento contable y aduanero confiable.
- Prohibido: gradientes neón, morado/índigo, emojis, glassmorphism, tarjetas genéricas con sombras iguales, hero de marketing e iconos de chispa "AI".
- Logo y favicon: SVG inline propio con arco de puente de piedra y dovelas en `#1F4D3F` sobre `#F5F2EC` + wordmark `Rumichaca` en semibold.

## Paleta (tokens CSS)
| token | hex | origen | uso |
|---|---|---|---|
| `--bg` | `#F5F2EC` | papel cálido | fondo principal de la aplicación |
| `--surface` | `#FFFFFF` | hoja contable | tarjetas de datos, tablas, formularios |
| `--surface-2` | `#EFEAE1` | piedra clara | encabezados de tabla, dropzone en reposo, bandas secundarias |
| `--ink` | `#1C211F` | tinta grafito | texto principal y cifras |
| `--muted` | `#5A615D` | pizarra neutra (≥4.5:1 sobre `--bg` y `--surface`) | texto secundario, fuentes y citas |
| `--line` | `#DDD6CA` | borde piedra | bordes `1px` en lugar de sombras |
| `--primary` | `#1F4D3F` | verde páramo | botones primarios, paso activo, enlaces activos (texto `#FFFFFF`) |
| `--primary-strong` | `#163A30` | páramo profundo | hover/active de botones primarios |
| `--primary-soft` | `#E7F0EC` | derivado suave | fondo sutil de selección / estado activo |
| `--accent` | `#A4532B` | piedra / terracota | detalles y borde de selección (nunca texto chico) |
| `--ok` / `--ok-bg` / `--ok-line` | `#2F6B3A` / `#EBF5ED` / `#C1DFC7` | semaforización aduanera | `LISTADA`, `READY`, ítem completo |
| `--warn` / `--warn-bg` / `--warn-line` | `#8A5A00` / `#FBF1D9` / `#E8D19A` | semaforización aduanera | `PROPUESTA`, `NEEDS_INPUT`, ítem pendiente |
| `--block` / `--block-bg` / `--block-line` | `#9B2C1F` / `#F8E3DE` / `#E5B5AA` | semaforización aduanera | `BLOCKED`, `CONFLICTO`, `SIN FUENTE`, faltante |
| `--sim-bg` / `--sim-line` / `--sim-ink` | `#E9E4D8` / `#8F8676` (`dashed`) / `#1C211F` | sello de papel timbrado | etiquetas `SIMULADA` y `Demo · datos simulados` (sin morado) |

## Tipografía
- Familias: `IBM Plex Sans` (400, 500, 600, 700) para cuerpo/títulos e `IBM Plex Mono` (400, 500, 600) para montos, NIT/RUC, subpartidas HS y hashes.
- Carga: self-hosted con `@fontsource/ibm-plex-sans` y `@fontsource/ibm-plex-mono` (solo subconjunto `latin`, sin CDN).
- Tamaños base: `16px` en desktop, `17px` en móvil; `font-variant-numeric: tabular-nums`; montos alineados a la derecha.

## Forma y espaciado
- Radios: `10px` en paneles/tarjetas de dominio, `8px` en inputs y botones, `6px` en badges/chips.
- Bordes: `1px solid var(--line)` en vez de sombras (sombra suave únicamente en hover/drag del dropzone).
- Escala de espaciado (múltiplos de 4 px): `4 / 8 / 12 / 16 / 24 / 32 / 48`.

## Layout y componentes de dominio
- Desktop (`1440px`): contenedor máximo `1200px`; barra superior con logo SVG, navegación (`Pre-vuelo · Jurado · Deck`) y badge fijo `Demo · datos simulados`; stepper horizontal (`1 Factura → 2 Revisar datos → 3 Pre-vuelo → 4 Decisión`).
- Paso 2 en desktop: dos columnas — izquierda vista previa del documento subido (`<img>` o `<embed>` de PDF / hoja simulada), derecha formulario editable de factura y líneas.
- Móvil (`390px`): una columna, stepper compacto (`Paso N de 4 · <título>`), botones principales fijos abajo en pasos 2–4, controles táctiles ≥44 px.
- Componentes de dominio: `StepUpload` (dropzone + galería de muestras reales), `StepReview` (visor documental + tabla de líneas editable), `StepPreflight` (resumen ISD sin exención, tabla líneas e ISD, comparador de rutas, checklist expediente), `StepDecision` (confirmación sin mover dinero + paquete JSON).

## Reglas de contenido e integridad
- Términos obligatorios (`COPY.md`): `pre-vuelo`, `expediente`, `ruta`, `SIN FUENTE: no calculo`, `"el modelo lee, el código decide"`, `"sin exención"`, `diferencia vs. 5% plano`.
- Advertencias visibles: `"ISD calculado sin exención de $1.446/quincena (no verificado con contador)."`, `"Esta aplicación nunca mueve dinero."`, `"Empresas, NIT/RUC y facturas son datos simulados."`, `Fintech (SIMULADA)`.
