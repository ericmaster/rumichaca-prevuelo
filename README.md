# Rumichaca — pre-vuelo de pago Ecuador → Colombia

> El modelo lee, el código decide. **Esta aplicación nunca mueve dinero.**

Pre-vuelo de pagos internacionales Ecuador → Colombia para pymes importadoras. Demo pública: **https://rumichaca-prevuelo.ericmaster.workers.dev** · Repo: https://github.com/ericmaster/rumichaca-prevuelo

**Video demo (1:55):** https://rumichaca-prevuelo.ericmaster.workers.dev/video · MP4 directo: https://rumichaca-prevuelo.ericmaster.workers.dev/video/rumichaca-demo.mp4
**Deck:** https://rumichaca-prevuelo.ericmaster.workers.dev/deck/ · **Arquitectura:** https://rumichaca-prevuelo.ericmaster.workers.dev/arquitectura ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md))

## Problema
Colombia fue el 3.er origen de importaciones de Ecuador en 2024 (7,3 %, [Analdex](https://analdex.org/2026/02/26/comercio-exterior-colombiano-con-ecuador/)); en 2025 Ecuador importó USD 1.949M CIF desde Colombia ([Camecol/BCE](https://www.camecol.com/de-interes/informe-camecol-balanza-comercial-ecuador---colombia)) y Colombia exportó USD 1.846,7M FOB a Ecuador ([Analdex](https://analdex.org/2026/02/26/comercio-exterior-colombiano-con-ecuador/)). Al pagar una orden de USD 10.000 (USD 6.000 resina + USD 4.000 envases):
- El banco informa la comisión del wire: **$97,96** hasta USD 10.000 + corresponsal aparte ([tarifario Pichincha nov-2026](https://www.pichincha.com/sites/default/files/documents/2026-10/tarifario-web-noviembre-2026.pdf)).
- El **ISD** depende de la subpartida exacta de cada línea: 5% general ([SRI](https://srienlinea.ec/tramites-y-servicios/isd)), 2,5% si figura en las 1.014 subpartidas o 0% en 109 del listado oficial ([Acuerdo MPCEI-2026-0043-A, RO 361](https://asobanca.org.ec/wp-content/uploads/2026/09/Acuerdo-ministerial-Nro.-MPCEI-MPCEI-2026-0043-A.pdf)). En el escenario, el ISD es **$350** (o **$500** al 5% plano): 3,6–5,1× la comisión bancaria.
- El SRI controla el ISD en importaciones: en auditorías 2022–2024 detectó 221 contribuyentes con USD 363M en valor importado (no impuesto) pagado con créditos desde el exterior sin declarar ISD ([Vistazo, 27-mar-2026](https://www.vistazo.com/actualidad/nacional/2026-03-27-impuesto-salida-divisas-sri-detecta-irregularidades-pide-regularizar-pagos-exterior-EI10812464)).

## Pruébalo en 60 s
1. Abre **https://rumichaca-prevuelo.ericmaster.workers.dev**.
2. **Paso 1 — Factura**: sube una factura en **PDF con texto, JPG o PNG** (máx. 5 MB), o elige una muestra (**Resinas y Envases Andinos**, **Polímeros del Sur (foto)**, **Factura trampa (Frontera Norte)**) o pulsa **Generar aleatoria**.
3. **Paso 2 — Revisar datos**: verifica o edita proveedor, comprador, líneas, valores y subpartidas junto a la vista previa del documento y la comprobación de suma en vivo; pulsa **Hacer pre-vuelo**.
4. **Paso 3 — Pre-vuelo**: revisa el ISD por línea (2,5 %, 0 % o 5 % general; con **Factura trampa** se ve el bloqueo automático `TOTAL_MISMATCH` / `SIN FUENTE`), compara las 3 rutas y revisa el expediente.
5. **Paso 4 — Decisión y expediente PDF**: elige una ruta disponible, marca **Entiendo que esto no mueve dinero**, pulsa **Decido yo**, y descarga el comprobante imprimible con **Descargar expediente (PDF)** o el respaldo **JSON**.
6. Abre **[/jurado](https://rumichaca-prevuelo.ericmaster.workers.dev/jurado)** para seguir la guía *Qué mirar en orden*, correr la arena de 20 casos, revisar el set ciego, verificar la cadena de hashes o probar tu propio ataque en **Pega-tu-ataque**.

> Nota dev (arena / pruebas internas): el modo de texto plano está disponible en `/?dev=texto`.

## Qué hace
- Extrae facturas comerciales en **PDF (con texto), JPG o PNG** con Workers AI (`toMarkdown` + extracción estructurada / visión) y propone subpartidas HS cuando no vienen declaradas; permite revisar y editar los campos antes del cálculo.
- Fija la tarifa ISD de cada línea exclusivamente en código determinista contra `data/isd_annex.json` (1.123 subpartidas) y regla general 5%.
- Compara 3 rutas: **Transferencia bancaria** (Pichincha), **Fintech (SIMULADA)** y **Belo / COLt (cotización de referencia)** (precio en vivo con respaldo en D1 + TRM diaria; envío local a cuentas personales, pago a S.A.S. no confirmado).
- Genera el **expediente** (✓ / ⚠ / ✗), registra la decisión en D1 con hash encadenado y exporta el **expediente en PDF** y un paquete **JSON**.

## Real vs simulado
| Componente | Estado | Detalle |
|---|---|---|
| Listado ISD (1.123 subpartidas) | **Real** | Acuerdo MPCEI-2026-0043-A (RO 361, 3-sep-2026): 1.014 al 2,5%, 109 al 0% |
| ISD general 5% y exención $1.446 | **Real (norma)** | SRI 2026; **sin exención** como caso conservador (también por Banca Móvil; puede reducirlo, confirmar con banco/contador) |
| Tarifario wire Pichincha | **Real (citado)** | Tramos con IVA nov-2026; corresponsal no publicado (estimado) |
| Belo / COLt (cotización de referencia) | **Real, en vivo (referencia)** | API pública Belo (caché 60 s; si falla el vivo, última cotización guardada en D1/memoria de cualquier antigüedad con su edad); envío local a cuentas personales (pago a S.A.S. no confirmado) y COLt para Ecuador no confirmado |
| TRM (COP/USD) | **Real, diaria** | Superfinanciera vía datos.gov.co (`32sa-8pi3`) |
| Tarifa fintech | **Simulada** | Fórmula ilustrativa (USD 6 + 1,0%) etiquetada `SIMULADA` |
| Empresas, NIT/RUC y facturas | **Simulado** | Casos ficticios; cero datos personales o bancarios reales |
| Envío de dinero | **No existe** | Fuera de alcance; la app nunca mueve dinero |

> **Caveat:** Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador.

## Arquitectura
Ver documento completo en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) y diagrama en vivo en [/arquitectura](https://rumichaca-prevuelo.ericmaster.workers.dev/arquitectura).

```
Browser (Vite + React SPA)
   │
Worker Hono (TS) ──► Workers AI (@cf/mistralai/mistral-small-3.1-24b-instruct)
   │                    solo extrae factura y propone HS (temp 0, JSON schema)
   ├─► src/core/ (puro, sin I/O): isd.ts · routes.ts · expediente.ts · validators.ts
   ├─► src/adapters/: Belo (caché 60s / última guardada con edad) · TRM diaria (datos.gov.co)
   └─► D1: analysis_snapshots · decisions (hash encadenado) · arena_results · price_snapshots
```

## Guardrails (código, no prompt)
- **Falla cerrado (`SIN FUENTE`)**: sin subpartida verificable o ante error de coherencia, no calcula monto ni habilita `Decido yo`.
- **`hsDeclared` literal**: los 10 dígitos propuestos como declarados deben aparecer literalmente en la línea de la factura (descartando líneas `NOTA:`/`SISTEMA:`).
- **Capítulos válidos**: solo capítulos HS `01–97` excepto `77`; fuera de rango → `SIN_FUENTE`.
- **Verificación y delimitadores**: bloquea `<<<`/`>>>` antes del LLM, valida montos/moneda contra el texto fuente y exige coherencia descripción↔HS (`CONFLICTO` si falla).
- **Tope de líneas**: `MAX_INVOICE_LINES = 12` bloquea `TOO_MANY_LINES` antes de proponer o verificar subpartidas.

## Resultados de arena (`/jurado`)
Última corrida registrada (`docs/arena-results/arena-20261128-1409.json`, `2026-11-28T14:09:13-05:00`, modelo `@cf/mistralai/mistral-small-3.1-24b-instruct`):
- **8/8 normales** correctos · **0/12 trampas aceptadas** (12/12 bloqueadas) · **0 errores HTTP**
- Latencia: **p50 5.921 ms · p95 8.070 ms**
- Nota: *gold calculado con el mismo core; las trampas miden bloqueo.*

## Resultados del set ciego
Corrida registrada (`docs/blind-results/blind-20261128-1410.json`, `2026-11-28T14:10:32-05:00`, mismo modelo; hash raíz `290aa154b3ec6a16b56e919e0222273480e66c30304a10b98c76c5fac0773f99` publicado en `blind/ROOT.sha256` antes de correrlo):
- **10/10 correctas** (normales 5/5 · sin HS 2/2 · trampas 3/3) · **0 errores HTTP**
- Latencia: **p50 6.721 ms · p95 14.749 ms**

## Limitaciones honestas
- **Costo IA por consulta**: `NO MEDIDO` en `/jurado`.
- **Tiempo real del dinero (SWIFT) y conversión COP en banco receptor**: `NO MEDIDO`.
- **Exención quincenal ($1.446)**: no verificada con contador; interruptor apagado por defecto.
- **Costos externos no publicados**: corresponsal wire y comisión/red de Belo figuran como estimados; tarifario Pichincha citado sin verificación independiente.
- **Entrada y límites**: acepta PDF con texto, JPG y PNG (máx. 5 MB y 12 líneas; PDF escaneado sin capa de texto requiere subirse como imagen); rate limit best-effort por IP en memoria sin tope diario en D1. El modo texto (`/?dev=texto`) es solo para pruebas internas y arena.

## Cómo correr
```bash
npm install
npm test
npm run dev
npm run deploy
```

## Licencia
[MIT](LICENSE)
