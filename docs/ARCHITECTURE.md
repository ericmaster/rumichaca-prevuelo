# Arquitectura de Rumichaca

Rumichaca corre en un solo Cloudflare Worker con Hono, Workers Assets, Workers AI y D1. **Esta aplicación nunca mueve dinero.** El modelo lee la factura y propone subpartidas; el código determinista fija tarifas, compara rutas, valida guardrails y registra la decisión humana.

## Diagrama del sistema

```mermaid
flowchart LR
  U[Navegador: Vite + React SPA] -->|HTTPS /api/*| W[Cloudflare Worker + Hono]
  U -->|GET /deck, /video, /arquitectura| A[Workers Assets estáticos]
  U -->|GET /video/*.mp4 con Range| R[Handler Range/206 en Worker]
  R -->|Lee objeto completo| A

  W -->|POST /api/extract y /api/analyze| AI["Workers AI: @cf/mistralai/mistral-small-3.1-24b-instruct (solo extrae y propone)"]
  W -->|Orquesta pipeline| C["src/core determinista: isd.ts, routes.ts, expediente.ts, validators.ts"]
  C -->|Tabla oficial 1.123 HS| J[data/isd_annex.json]
  C -->|Sin fuente o incoherencia| F[Falla cerrado: SIN FUENTE]

  W -->|Caché 60 s + respaldo D1| P[src/adapters/prices.ts]
  P -->|Vivo o última guardada con edad| B[API Belo]
  P -->|Vivo o vigente del día / ≤5 min| T[TRM Superfinanciera datos.gov.co]

  W -->|Snapshots, arena, set ciego y cadena SHA-256| D1[(Cloudflare D1)]
  W -.->|Fuera de alcance| NO[Nunca mueve dinero]
```

## Flujo de un pre-vuelo

1. El navegador envía un PDF con texto, JPG o PNG a `/api/extract`, o usa una factura de ejemplo.
2. En el Worker, `toMarkdown` y `@cf/mistralai/mistral-small-3.1-24b-instruct` extraen proveedor, comprador, líneas y subpartidas declaradas o propuestas. Nunca emiten tarifas ni montos de impuesto.
3. La persona revisa o edita los campos en la interfaz y envía `/api/analyze`.
4. `src/core` valida la factura (`validators.ts`), consulta las 1.123 subpartidas de `data/isd_annex.json` (`isd.ts`), obtiene precios de `src/adapters/prices.ts`, compara rutas (`routes.ts`) y arma el checklist (`expediente.ts`).
5. Si la persona confirma en `/api/decide`, D1 guarda el registro en `decisions` encadenado con SHA-256 y la interfaz habilita el expediente PDF y JSON.

## Falla cerrado y cadena de hashes

- **Falla cerrado (`SIN FUENTE`):** si falta una subpartida verificable, un capítulo HS está fuera de `01` a `97` (o es `77`), el total declarado no cuadra con las líneas, hay más de 12 líneas (`MAX_INVOICE_LINES`) o aparecen delimitadores sospechosos, el núcleo detiene el cálculo (`BLOCKED`) y no habilita `Decido yo`.
- **Precios con respaldo y edad:** Belo usa fetch en vivo con caché en memoria de 60 s y respaldo en D1 (`price_snapshots`). Si falla el vivo, sirve la última cotización guardada de cualquier antigüedad con su etiqueta de edad; solo marca `SIN FUENTE` si nunca existió un precio. La TRM oficial diaria sirve respaldo dentro del día de vigencia o hasta 5 minutos.
- **Cadena de hashes en D1:** cada decisión en `decisions` toma el `hash` del último registro (o 64 ceros en el génesis), serializa el payload con `canonicalJson` y calcula `sha256Hex(prevHash + payload)`. Un índice único en `prev_hash` (`idx_decisions_prev_hash_unique`) evita bifurcaciones concurrentes. `/api/audit/verify` recalcula toda la cadena.
- **Video con `Range/206`:** Workers Assets ignora la cabecera `Range` y rompe el avance en `<video>`. El Worker intercepta `/video/*.mp4` con `parseRange` (`src/core/range.ts`) y devuelve `206 Partial Content` o `416` según corresponda.

## Real vs simulado

| Componente | Estado | Detalle en producción |
|---|---|---|
| Listado ISD (1.123 subpartidas) | Real | Acuerdo MPCEI-2026-0043-A (RO 361): 1.014 al 2,5% y 109 al 0%; resto 5% |
| Exención quincenal ($1.446) | Real (norma) | Apagada por defecto (caso conservador); requiere confirmar con banco o contador |
| Tarifario wire Pichincha | Real (citado) | Nov-2026 (personas, IVA incl.); corresponsal estimado |
| Belo / COLt | Real en vivo (referencia) | Caché 60 s + respaldo D1 de cualquier antigüedad con edad; cuentas personales (S.A.S. y COLt para EC no confirmados) |
| TRM (COP/USD) | Real, diaria | Superfinanciera vía `datos.gov.co` (`32sa-8pi3`) |
| Fintech internacional | Simulada | Fórmula ilustrativa (`USD 6 + 1,0%`) etiquetada `SIMULADA` |
| Empresas, RUC/NIT y facturas | Simulado | Datos ficticios sin información bancaria real |
| Envío de dinero | No existe | Esta aplicación nunca mueve dinero |

## Archivos principales

- [src/index.ts](../src/index.ts): rutas HTTP, rate limit por IP, cabeceras CSP, handler `Range/206` para `/video/*.mp4`.
- [src/pipeline/analyze.ts](../src/pipeline/analyze.ts): orquestación de extracción, verificación y pre-vuelo.
- [src/core/](../src/core/): cálculo puro de ISD (`isd.ts`), rutas (`routes.ts`), expediente (`expediente.ts`), validadores (`validators.ts`) y `parseRange` (`range.ts`).
- [src/adapters/prices.ts](../src/adapters/prices.ts): caché de 60 s, snapshots D1 y fallback de Belo y TRM.
- [src/ai/](../src/ai/): `extract.ts`, `propose.ts`, `verify.ts`, `run.ts` con esquemas estrictos.
- [src/store.ts](../src/store.ts): tablas D1, arena, set ciego y cadena SHA-256 en `decisions`.
- [web/src/](../web/src/): SPA en React (`PreflightPage.tsx`, `JuradoPage.tsx`).
