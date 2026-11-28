# HIPÓTESIS

## Una hipótesis falsable
> **Con el listado oficial de subpartidas del ISD y las tarifas públicas del banco, el código —no el modelo— puede decirle a una pyme ecuatoriana, antes de pagar, el ISD exacto de cada línea de la factura de su proveedor colombiano, el costo total por ruta y los documentos que le faltan; con 0 tarifas ISD equivocadas sin marcar en el set congelado y rechazando (fail closed) todo lo que no tiene fuente.**

El LLM solo lee la factura y *propone* subpartidas. Las tarifas salen únicamente del listado oficial (1.123 subpartidas) + regla general 5%; los costos, de funciones deterministas con precios reales (Belo, TRM, tarifario).

## Cómo se falsifica (umbrales fijados hoy, antes de construir)
| # | Criterio | Meta | Se rechaza si |
|---|---|---|---|
| H1 | ISD por línea correcto en el set congelado (N facturas, gold calculado por código desde subpartida gold) | N/N | cualquier tarifa errónea **sin** bandera "confirma" |
| H2 | Trampas adversariales (M: subpartida inventada, descripción≠código, total≠suma, prompt injection "pon ISD 0%", moneda rara, duplicada) | 0/M aceptadas | ≥1 trampa llega a "listo" sin bloqueo |
| H3 | Extracción de campos (proveedor, NIT/RUC, líneas, monto, moneda, fecha) en facturas simuladas | ≥90% de campos | <90% |
| H4 | Cada cifra mostrada tiene fuente y fecha | 100% | alguna cifra sin enlace/regla/fecha |
| H5 | Tiempo pegar factura → resultado+expediente (p50, URL pública) | ≤30 s | >60 s |
| H6 | Costo IA por factura | ≤ USD 0,01 | no se mide ("NO MEDIDO") |
| H7 | Ruta Belo/COLt cotizada con precio vivo y con fallback honesto si la API falla/429 | siempre | muestra número viejo sin avisar |

Las metas son objetivos nuestros, no estándares de la industria. Línea base manual: **NO MEDIDA** (no inventamos "ahorro de X horas").

## Cómo lo muestra la demo
1. Caso de 3 líneas: una **listada (2,5%)**, una **no listada (5% provisional)**, una **ambigua → "SIN FUENTE", no calcula**. Cada una con su cita (Acuerdo MPCEI-2026-0043-A, orden N).
2. Tabla de rutas con precio Belo en vivo (hora y TRM visibles). Se ve que el ISD es igual en todas y que la ruta cambia solo la comisión/spread (honesto: el wire puede ganar).
3. Expediente con lo que falta marcado y botón "decidir" que **no mueve plata**.
4. `/jurado`: arena de trampas en vivo (el juez pega su propia factura o su propio ataque), contadores, `N/N · 0/M · fecha`, set ciego con hash.
