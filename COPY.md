# COPY.md — Fuente única de copy

Todo texto visible en app, README, deck, video y entrega debe respetar este glosario y usar las frases de caveat sin alterarlas.

## Glosario

### Términos obligatorios / permitidos
- **pre-vuelo**: revisión previa al pago internacional (extraer, clasificar, cotizar, armar expediente).
- **expediente**: lista de verificación de documentos y requisitos (✓ / ⚠ / ✗) previa al pago.
- **ruta**: canal de pago comparado (`Transferencia bancaria`, `Fintech (SIMULADA)`, `Belo / COLt (cotización de referencia)` — envío local a cuentas personales, pago a S.A.S. y COLt para Ecuador no confirmados).
- **SIN FUENTE**: estado de bloqueo cuando una línea no tiene subpartida verificable (`SIN FUENTE: no calculo`).
- **"el modelo lee, el código decide"**: principio de arquitectura; el LLM extrae y propone, el código determinista fija tarifas y montos.
- **"sin exención"**: cálculo conservador por defecto sin aplicar la exención quincenal de USD 1.446 (que también aplica por Banca Móvil; solo la exención adicional por motivo requiere agencia).
- **diferencia vs. 5% plano**: comparación informativa frente a la tarifa general de ISD (nunca "ahorro").

### Términos prohibidos
- "ahorro garantizado", "ahorras $X"
- "verificado con contador", "aprobado por el SRI"
- "envía dinero", "transfiere", "paga desde la app", "banco conectado"
- "cripto autorizado en Ecuador"
- Superlativos o promesas sin fuente ("el mejor", "revolucionario", "100% infalible", "instantáneo")

## Pitch de UNA línea
Rumichaca es el pre-vuelo de pagos Ecuador → Colombia donde el modelo lee la factura, el código decide el ISD con el listado oficial y compara rutas con fuentes citadas (la fintech es SIMULADA), y la persona decide sin que la app mueva dinero.

## Pitch de 3 líneas
1. Una pyme en Ecuador que importa desde Colombia conoce la comisión del wire ($97,96 hasta USD 10.000), pero no el ISD calculado sin exención por subpartida ($350 a $500 en un caso de USD 10.000) ni qué documentos faltan antes de ir al banco.
2. Rumichaca separa lectura de cálculo: la IA lee la factura y propone subpartidas, mientras el código fija el ISD con las 1.123 subpartidas del Acuerdo MPCEI-2026-0043-A, compara rutas con fuentes citadas (la fintech es SIMULADA), precio Belo en vivo y TRM diaria, y arma el expediente; sin fuente, falla cerrado.
3. La app nunca mueve dinero: entrega el expediente listo, registra la decisión con hash encadenado y expone en `/jurado` una arena de 20 casos (8 normales y 12 trampas) para probar los guardrails en vivo.

## Los 3 beats de demo (≤ 3:00)

| Beat | Tiempo | Qué existe hoy en la UI | Mensaje |
|---|---|---|---|
| **1. Pre-vuelo por pasos (archivo → revisar → pre-vuelo)** | 0:00–1:40 | Paso 1 (`Factura`): subir PDF/JPG/PNG o elegir `Resinas y Envases Andinos`, `Polímeros del Sur (foto)`, `Factura trampa (Frontera Norte)` o `Generar aleatoria` (`Usar esta`). Paso 2 (`Revisar datos`): campos editables con vista previa y suma en vivo → `Hacer pre-vuelo`. Paso 3 (`Pre-vuelo`): `Líneas e ISD`, `Comparación de rutas` (`Transferencia bancaria`, `Fintech internacional (SIMULADA)`, `Belo / COLt (cotización de referencia)`) y `Expediente previo al pago` (la factura trampa bloquea con `TOTAL_MISMATCH` / `SIN FUENTE`). Nota dev: `/?dev=texto` para arena. | El modelo lee, el código decide. Si falta fuente o la factura es inconsistente, bloquea. |
| **2. Decisión y expediente PDF sin mover dinero** | 1:40–2:10 | Elegir ruta disponible, pulsar `Continuar a decisión`, marcar `Entiendo que esto no mueve dinero` y pulsar `Decido yo: usar ...`. Se registra hash encadenado en D1 y habilita `Descargar expediente (PDF)` y `JSON`. | La persona decide con todas las fuentes y fechas a la vista; la app nunca mueve dinero. |
| **3. Arena y guardrails en `/jurado`** | 2:10–3:00 | Navegar a `/jurado`: guía `Qué mirar en orden`, titular `8/8 normales · 0/12 trampas aceptadas`, botón `Correr 20 casos (~20 s)` / `Volver a correr`, set ciego congelado, sección `Pega-tu-ataque`, tabla `Real vs simulado` y `Verificar cadena`. | Los guardrails se prueban en vivo con ataques reales y trazabilidad verificable. |

## Frases de caveat idénticas (app, deck, video y entrega)
- **Sin exención:** `Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador.`
- **Fintech simulada:** `Fintech internacional (SIMULADA): tarifa ilustrativa, no representa una cotización real.`
- **Datos simulados:** `Empresas, NIT/RUC y facturas son datos simulados.`
- **No mueve dinero:** `Esta aplicación nunca mueve dinero.`
- **TRM diaria y precios Belo:** `TRM oficial diaria (Superfinanciera vía datos.gov.co); precios Belo en vivo con caché de 60 s y, si falla el vivo, última cotización guardada de cualquier antigüedad con su edad.`
