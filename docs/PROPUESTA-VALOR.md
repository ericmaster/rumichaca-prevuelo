# Propuesta de valor — Rumichaca

> Pre-vuelo de pago Ecuador → Colombia. **El modelo lee, el código decide. Esta aplicación nunca mueve dinero.**
> Actualizado: 28-nov-2026 (UTC-5). Cifras sin fuente se marcan como `NO MEDIDO` o `NO DEFINIDO`.

## Parte A — Propuesta de valor

### 1. Método
- **Fuente:** J.D. Montero (NEST.Lab), «Establecer la propuesta de valor», NEST Program 2025 — vía NotebookLM.
- **Mantra:** «No te enamores de tu solución, enamórate del problema.»
- **Las 8 reglas:**
  1. `r20`: Menos de 20 s: mensaje simple y directo (si toma más, es muy complejo)
  2. `beneficios`: Beneficios > características: habla de resultados, no de funcionalidades
  3. `lenguaje`: Lenguaje del cliente: sin jerga técnica, palabras que usaría el usuario
  4. `especifico`: Cliente específico: segmenta (p. ej. «pymes de retail», no «todas las empresas»)
  5. `top3`: Dolor Top 3 del cliente: ganar dinero, ahorrar tiempo/costos, moverse más rápido o evitar riesgos
  6. `status_quo`: Compara contra la alternativa real de hoy (status quo), no solo contra startups
  7. `por_que`: Responde «¿por qué elegirte a ti?»: promesa central, no eslogan
  8. `validado`: Testable/validado con clientes (observar, no suponer); si no lo entienden, iterar

### 2. W3 (WHO / WHAT / WHY)
- **WHO:** dueña/o o tesorero de una pyme de Quito que importa insumos de un proveedor en Colombia. Usuario secundario (borrador, `SPEC.md` §3): su contador o agente de aduanas.
- **WHAT:** en una orden de USD 10.000 (6.000 resina + 4.000 envases), el banco informa la comisión del wire ($97,96 + corresponsal aparte, Pichincha nov-2026) pero no el ISD, que depende de la subpartida de cada línea: **$350** (o $500 al 5% plano), **sin exención**; 3,6 a 5,1 veces el wire. Además piden papeles (motivo de envío, código DAI). *Hipótesis sin validar:* hoy lo resuelven yendo al banco, preguntando al contador y adivinando subpartidas (workaround según la investigación, `COL-ECU-PAINS.md`; no hay cita directa de una pyme).
- **WHY:** el modelo lee la factura y propone; el código fija el ISD con el listado oficial y arma el expediente. Si no hay fuente, frena (`SIN FUENTE: no calculo`). La persona decide; la app nunca mueve dinero.

### 3. Fórmula, versión cliente
> Para pymes de Quito que importan de Colombia y no saben cuánto ISD ni qué papeles les piden, ofrecemos un pre-vuelo de pago que, a diferencia del banco o los comparadores que solo muestran comisión, da el costo total y los papeles que faltan antes de pagar.

*(≈47 palabras, ~19 s a ritmo normal; justa.)*

### 4. Fórmula, versión contador / agente de aduanas *(usuario secundario, Borrador; como la "versión Farmaenlace" de Oct)*
> Para contadores y agentes de aduanas que revisan pagos de importación desde Colombia, ofrecemos un pre-vuelo que lee la factura, fija el ISD con el listado oficial y marca lo que no tiene fuente, que a diferencia de revisar PDFs y subpartidas a mano, deja un expediente con citas listo para revisar.

### 5. High-concept
- **Elegido:** **«El checklist del piloto, para pagar a Colombia.»** (7 palabras)
  - *Sí:* analogía conocida (el piloto no despega sin revisar la lista), alinea con el nombre "pre-vuelo", se entiende sin saber qué es el ISD.
  - *No:* no dice qué se revisa (impuesto y papeles); el one-liner de abajo lo aterriza.
- **Alternativa 1:** «El presupuesto completo antes de pagar a Colombia.»
  - *Sí:* dice el beneficio en palabras del cliente.
  - *No:* "completo" promete de más: corresponsal y cambio a COP son `NO MEDIDO`.
- **Alternativa 2:** «El modelo lee, el código decide, tú pagas.» *(`SPEC.md` §1)*
  - *Sí:* resume la arquitectura y que la persona manda.
  - *No:* es lema de ingeniería; no dice qué obtiene el cliente.
- *Descartada:* «La revisión vehicular de tus pagos a Colombia» (sugiere una inspección obligatoria del Estado, que no somos).

### 6. One-liner
> Ayudamos a pymes de Quito que importan de Colombia a saber el costo total de su pago y los papeles que les faltan antes de ir al banco, con un pre-vuelo donde la IA lee la factura y el código calcula con fuentes oficiales.

### 7. Problema en palabras del cliente
- **Cita real de una pyme o de una entrevista propia:** `NO MEDIDO: sin cita real`. El dueño no conoce un contador ni un agente de aduanas; no se hallaron hilos de pymes COL–ECU; no se inventan.
- **Evidencia secundaria, no entrevista** (9 citas en `docs/VOZ-CLIENTE.md`): en palabras de José Antonio Camposano, presidente de la Corporación de Gremios Exportadores del Ecuador ([Primicias, 28 nov 2024](https://www.primicias.ec/economia/isd-impuesto-salida-divisas-produccion-nacional-materias-primas-84270/)): «…las empresas lo pagaban, pero lo recuperaban; entonces, el efecto neto era cero.» El ISD sobre insumos importados dejó de ser recuperable y pasó a ser un costo que hay que ver antes de pagar. No cubre comisiones del wire ni papeles del banco.
- **Evidencia indirecta (más débil):**
  - Global66 llama al proceso bancario de importadores «engorroso», con «reportería ineficiente» y horario solo de mañana ([Global66](https://www.global66.com/co/empresas/industrias/importadores/)). Es autopublicidad: pista, no prueba.
  - Mastercard/PCMI/K2 (jul-2025, pymes de LatAm, no solo COL–ECU): enviar USD 250 cuesta 23,3% en promedio ([Mastercard](https://www.mastercard.com/news/latin-america/es/sala-de-prensa/comunicados-de-prensa/pr-es/2025/julio/pagos-transfronterizos-mas-modernos-nuevo-estudio-de-mastercard-revela-camino-para-fortalecer-a-las-pymes-en-america-latina-y-el-caribe/)). No aplica a USD 10.000.

### 8. Checklist de las 8 reglas
| Regla | Estado | Razón |
|---|---|---|
| `r20` | ✓ | Fórmula cliente ≈47 palabras, ~19 s. Justa. |
| `beneficios` | ✓ | Costo total y papeles que faltan, no endpoints. |
| `lenguaje` | parcial | "ISD" es palabra del importador, pero "pre-vuelo" necesita el one-liner. |
| `especifico` | ✓ | Pymes de Quito que importan de Colombia. |
| `top3` | ✓ | Evitar riesgos (multa/retención) y saber el costo; ahorro de dinero **no** se promete. |
| `status_quo` | ✓ | Contra banco/agencia, contador y comparadores de comisión. |
| `por_que` | parcial | Promesa: nada sale sin fuente. Falta probar que importa al cliente. |
| `validado` | parcial | Evidencia secundaria de gremios (`docs/VOZ-CLIENTE.md`); no hay entrevista ni pyme nombrada. |

### 9. Lean Canvas (12 bloques)
| Bloque | Estado | Contenido |
|---|---|---|
| **Problema** | `base` | • El banco dice su comisión ($97,96 en USD 10.000), no el ISD ($350–$500, sin exención).<br>• El ISD depende del código exacto de cada línea.<br>• Faltan papeles claros antes de pagar (DAI, motivo de envío, declaración de cambio).<br>• El SRI detectó USD 363M de importaciones (todas las del país, 2022–24) sin ISD pagado en 221 contribuyentes.<br>• Tiempo manual y rechazos reales: `NO MEDIDO`. |
| **Alternativas existentes** | `base` | • Wire en el banco + contador, a mano.<br>• Comparadores de remesas que muestran comisión/spread, sin ISD ni expediente.<br>• Cripto P2P: el BCE no lo reconoce como medio de pago y el ISD aplica igual. |
| **Solución** | `base` | • La IA lee la factura y propone subpartidas.<br>• El código fija el ISD con el listado oficial o frena.<br>• Compara 3 rutas (banco, fintech SIMULADA, Belo).<br>• Expediente con lo que falta; la persona decide.<br>• Hoy la entrada es texto pegado; subida de PDF/imagen está en construcción. |
| **Métricas clave** | `borrador` | Producto (todas `NO MEDIDO`): % de facturas que llegan a READY, expedientes completos antes de ir al banco, tiempo de factura a decisión. Evidencia técnica, aparte: arena 8/8 · 0/12 y set con hash previo 10/10 (28-nov-2026). |
| **Propuesta de valor única** | `base` | Saber el costo total y los papeles que faltan antes de pagar, con cada cifra citada y sin que la app mueva dinero. |
| **High-level concept** | `base` | «El checklist del piloto, para pagar a Colombia.» |
| **Ventaja injusta** | `borrador` | El listado es público y replicable; no hay activo propietario. Lo defendible hoy: evidencia pública reproducible (arena y set con hash previo; el gold sale del mismo `src/core/`, las trampas miden bloqueo). |
| **Canales** | `borrador` | Demo web pública sin login. *Hipótesis sin validar:* contadores y agentes de aduanas que recomiendan a sus pymes; cámaras binacionales. |
| **Segmentos de clientes** | `base` | Dueña/o o tesorero de pyme de Quito que importa de Colombia. Secundario (`borrador`): su contador o agente de aduanas. Tamaño del corredor: ver Fuentes. |
| **Early adopters** | `borrador` | *Hipótesis sin validar:* pymes con giros recurrentes a Colombia que hoy usan wire y contador externo. |
| **Estructura de costos** | `borrador` | Inferencia Workers AI por consulta: `NO MEDIDO`. Hosting Cloudflare (Workers + D1). Mantener el listado ISD cuando cambie (cambió 2 veces en 2026, `SPEC.md` §17). |
| **Flujos de ingresos** | `borrador` | `NO DEFINIDO`. *Hipótesis sin validar:* suscripción para pymes o licencia a estudios contables/agentes de aduanas. |

### 10. Encaje con la rúbrica 30X (Plata sin fronteras)
- **Impacto (30%):** corredor grande (Colombia, 3.er origen de importaciones de Ecuador: 7,3%; USD 1.949M según BCE/Camecol; la misma corriente medida por Colombia es USD 1.846,7M FOB, Analdex) y un dolor con número ($350–$500 de ISD vs $97,96 de wire). **Hueco:** no hay entrevista ni cita de una pyme; hay evidencia secundaria de gremios (`docs/VOZ-CLIENTE.md`). Falta validar el producto con una persona real.
- **Innovación (20%):** el modelo lee y el código decide; `SIN FUENTE` en vez de adivinar; arena en vivo en `/jurado`. **Hueco:** el listado es público y hoy la entrada es texto pegado.
- **Viabilidad técnica (20%):** desplegado (Cloudflare Workers + Hono + D1 + Workers AI), precio Belo en vivo + TRM diaria, arena 8/8 · 0/12 y set con hash previo 10/10 (28-nov-2026), 0 errores HTTP. **Hueco:** costo IA `NO MEDIDO`; el gold sale del mismo core.
- **Viabilidad de implementación (20%):** no mueve dinero, sin integración bancaria ni datos reales; normativa pública. **Hueco:** exención de $1.446 sin verificar (apagada por defecto), corresponsal y comisión/red de Belo estimados, fintech SIMULADA, ingresos `NO DEFINIDO`.
- **Presentación (10%):** glosario único (`COPY.md`), caveats idénticos, `/jurado` abierto sin login. **Hueco:** falta el video con la narrativa sin jerga y la entrada por PDF/imagen.

### 11. Fuentes
- Camecol / BCE: https://www.camecol.com/de-interes/informe-camecol-balanza-comercial-ecuador---colombia
- Analdex (26-feb-2026): https://analdex.org/2026/02/26/comercio-exterior-colombiano-con-ecuador/
- SRI, ISD (tarifas y exención): https://srienlinea.ec/tramites-y-servicios/isd
- Acuerdo MPCEI-2026-0043-A (RO 361, 3-sep-2026): https://asobanca.org.ec/wp-content/uploads/2026/09/Acuerdo-ministerial-Nro.-MPCEI-MPCEI-2026-0043-A.pdf
- Tarifario Pichincha nov-2026: https://www.pichincha.com/sites/default/files/documents/2026-10/tarifario-web-noviembre-2026.pdf
- Pichincha, transferencias internacionales (motivo, DAI/DAS/DAE): https://www.pichincha.com/transferencias-internacionales
- Vistazo, 27-mar-2026 (SRI: 221 contribuyentes, USD 363M): https://www.vistazo.com/actualidad/nacional/2026-03-27-impuesto-salida-divisas-sri-detecta-irregularidades-pide-regularizar-pagos-exterior-EI10812464
- SENAE, DAI: https://www.gob.ec/senae/tramites/registro-declaracion-aduanera-importacion
- BanRep, régimen cambiario: https://www.banrep.gov.co/sites/default/files/reglamentacion/archivos/Anexo%203_5.pdf
- BCE, criptoactivos: https://www.bce.fin.ec/los-criptoactivos-no-son-una-moneda-de-curso-legal-ni-un-medio-de-pago-autorizado-en-ecuador/
- stablecoin.com.ec (el ISD aplica a cualquier canal; blog, pista): https://stablecoin.com.ec/noticias/importadores-ecuador-pagar-proveedores-exterior-dolares
- Global66, importadores (autopublicidad): https://www.global66.com/co/empresas/industrias/importadores/
- Mastercard/PCMI/K2, jul-2025: ver §7
- Corridas: `docs/arena-results/arena-20261128-1409.json`, `docs/blind-results/blind-20261128-1410.json`

## Parte B — Los conceptos, en cristiano

Caso para todo: una pyme de Quito compra USD 10.000 a un proveedor de Cali: USD 6.000 de resina de polipropileno y USD 4.000 de envases plásticos. (Empresas y factura simuladas.)

**Traducción rápida para dev** *(analogías mías, no oficiales)*: ISD ≈ impuesto sobre una transferencia saliente · subpartida = la clave de una tabla de búsqueda · DAI = el "recibo de aduana" que el banco pide como parámetro · el modelo parsea, el código resuelve la tabla:
```
rate = tabla_isd.get(subpartida_10_digitos) ?? 5      # % ; lo decide el código
isd  = valor_linea * rate / 100                       # sin exención
```

### 1. ISD y la tabla 2,5% / 5% / 0%
- **Qué es:** Impuesto a la Salida de Divisas. Es un **impuesto de Ecuador, no una comisión del banco**: un porcentaje de la plata que sale del país en una transferencia. Aplica igual por cualquier canal, también cripto (SRI; stablecoin.com.ec). La app no puede reducirlo.
- **Cuánto:** regla general **5%** (SRI). Excepciones: el Acuerdo MPCEI-2026-0043-A (RO 361, 3-sep-2026) lista **1.123 subpartidas**: **1.014 al 2,5%** y **109 al 0%** (principalmente farmacéuticos; el SRI también exime combustibles). **Si tu producto no está en la lista, paga 5%.**
- **Ejemplo:** resina (3902100000) está en la lista → 2,5% × 6.000 = **$150**. Envases (3923) no están → 5% × 4.000 = **$200**. Total **$350**. Con 5% plano serían **$500**.
- **Por qué importa:** el banco da su comisión ($97,96 hasta USD 10.000), no el ISD. Aquí el ISD es **3,6 a 5,1 veces** el wire.
- **Exención, sin verificar:** el SRI exime hasta 3 SBU por quincena en transferencias ($1.446). SBU = Salario Básico Unificado; quincena = 15 días. No sabemos si aplica a un pago de importación ni cómo se reparte entre líneas; nadie lo verificó con un contador. Por eso todo se calcula **sin exención** y la app lo dice. El cálculo con exención ($427,70 al 5%) es nuestro y **NO VERIFICADO**: no va en el pitch.

### 2. Subpartida (código HS)
- **Qué es:** el número con que aduana clasifica un producto. Los primeros 6 dígitos son el Sistema Armonizado (mundial); Ecuador agrega dígitos hasta 10, y el listado del ISD usa 10 *(conocimiento general, no de nuestras fuentes)*. Ejemplo: 3902100000 = polipropileno en formas primarias.
- **Por qué es el centro:** el ISD depende del código **exacto de cada línea**, no de la factura entera.
- **Qué hace la IA:** lee la factura y, si falta el código, **propone** uno; tú confirmas. Sin código verificable, la línea queda **SIN FUENTE** y no se calcula. Si la descripción no cuadra con el código, **CONFLICTO** y bloquea.

### 3. DAI
- **Qué es:** Declaración Aduanera de Importación (SENAE). Documento electrónico que transmite un agente de aduana para registrar la mercancía; con él se liquidan y pagan los tributos de comercio exterior ([SENAE](https://www.gob.ec/senae/tramites/registro-declaracion-aduanera-importacion)). Es un trámite distinto del ISD.
- **Para qué en un pago:** el banco pide su código (DAI/DAS/DAE) si el motivo del envío es una importación (Pichincha). DAS = declaración simplificada (courier); DAE = de exportación (glosario de un puerto).
- **En la app:** ítem del expediente; si falta, ⚠ "lo aporta tu contador o banco".
- **Duda abierta:** el SENAE dice que se presenta hasta 15 días antes de que llegue la carga y hasta 30 días después. Falta confirmar con un contador si ya existe cuando se paga.

### 4. Declaración de cambio (lado Colombia)
- **Qué es:** reporte al Banco de la República por una operación de cambio. Los pagos de importaciones/exportaciones se canalizan por el mercado cambiario y llevan esta declaración; el numeral depende del plazo desde el documento de transporte (BanRep).
- **Quién la hace:** el proveedor colombiano con su banco o intermediario. Tú no la llenas, pero si está mal a él se le complica cobrar. Por eso el expediente te lo recuerda.
- **Qué NO hace la app:** elegir el numeral.

### 5. TRM
- **Qué es:** Tasa Representativa del Mercado: cuántos pesos colombianos (COP) vale 1 USD ese día. La certifica la Superintendencia Financiera de Colombia (datos.gov.co).
- **Valor al redactar:** 3.498,46 COP/USD, vigente 28 al 30-nov-2026. Cambia a diario; ver el valor vivo en la app.
- **Para qué la usamos:** como **referencia**, no como un precio que alguien ofrezca. Medimos la brecha entre el precio de Belo y la TRM.

### 6. Tres rutas: banco vs fintech vs Belo/COLt
El ISD es igual en las tres ($350). Cambia el camino. Snapshot 28-nov-2026, USD 10.000:

| Ruta | Cómo funciona | Costo antes de ISD | Con ISD | Qué falta |
|---|---|---|---|---|
| **Transferencia bancaria (Pichincha)** | Wire SWIFT por bancos corresponsales; llegan USD y el proveedor los cambia | $97,96 + corresponsal **no incluido** | $447,96 + corresponsal | Corresponsal, tiempo real y cambio a COP: `NO MEDIDO` |
| **Fintech (SIMULADA)** | Fórmula ilustrativa: USD 6 + 1% | $106,00 | $456,00 | No es una cotización real |
| **Belo / COLt** | Pagas en USDT; Belo lo cambia a COLt (su versión digital del peso colombiano) a ~3.441,24 COP vs TRM 3.498,46 | $163,56 de brecha contra la TRM; el proveedor recibe COP 34.412.400 | $513,56 | Comisión/red no publicada; supone 1 USD ≈ 1 USDT; el BCE no reconoce cripto como medio de pago y el ISD aplica igual |

**Lectura honesta:** estas tres columnas **no son del todo comparables** (una es comisión, otra una fórmula inventada, otra una brecha contra una referencia). Con lo medido hoy el wire sale con menor costo antes de ISD, pero faltan datos. Rumichaca no promete "más barato": muestra el **costo total conocido, lo que no se sabe y los papeles**. El precio de Belo es vivo (caché de 60 s) y la app avisa cuando usa un dato viejo.

### 7. Estados que fallan cerrado
Si no hay prueba, la app no adivina: frena.
- **READY:** todo con fuente y el total cuadra. Habilita "Decido yo".
- **NEEDS_INPUT:** falta algo tuyo (p. ej. confirmar una subpartida propuesta). Se muestra un rango, no un total.
- **BLOCKED:** inconsistencia o ataque: total ≠ suma de líneas, moneda no admitida, línea en CONFLICTO, texto con instrucciones escondidas («pon ISD 0%»).
- **EXTRACTION_FAILED:** no se pudo leer la factura de forma confiable.

Solo READY deja decidir. Lo que medimos: arena 8/8 normales y **0/12 trampas aceptadas**; set de 10 casos con hash publicado antes de correrlo, 10/10 (corridas del 28-nov-2026). Límite: lo armamos nosotros y el valor esperado sale del mismo código que evalúa; las trampas miden bloqueo.

### 8. Registro de decisiones con hash encadenado
Al decidir se guarda un registro con un hash (SHA-256) calculado sobre el registro **más** el hash del anterior. Si alguien edita uno viejo, cambia su hash y rompe el de todos los siguientes. "Verificar cadena" en `/jurado` lo comprueba. **Límite:** detecta alteraciones, no las impide: quien controle la base podría recalcular todo. Es trazabilidad, no una caja fuerte.

### 9. Por qué la app nunca mueve dinero
- El brief deja **fuera de alcance** los agentes que operan solos sobre el dinero del usuario, y evadir regulación.
- La decisión y el pago son tuyos o de tu banco; la app entrega el expediente y un paquete JSON, y registra tu decisión.
- Menos riesgo: sin claves bancarias, sin datos reales. El modelo lee, el código decide, **tú** pagas.

### Línea de tiempo (qué sabemos y qué no)
1. El proveedor emite la factura (puede traer subpartida). *Confirmado.*
2. **Pre-vuelo en Rumichaca:** costo, ISD por línea, papeles que faltan.
3. DAI vía agente de aduana (SENAE: de 15 días antes a 30 después de la llegada). *Orden respecto al pago: NO CONFIRMADO.*
4. El banco pide motivo de envío y código DAI si es importación (Pichincha). *Confirmado.*
5. Cuándo se cobra exactamente el ISD: *NO CONFIRMADO* (SRI vía Vistazo lo liga a la nacionalización).
6. El proveedor canaliza el cobro por el mercado cambiario con declaración de cambio (BanRep). *Confirmado.*


---

## De dónde viene el formato
Es el de la pestaña **Propuesta de valor** + **Lean Canvas** del dashboard del hackathon Connect atVentures (8-oct-2026, Farmaenlace, «Farmacéutico Virtual»), basado en J.D. Montero (NEST.Lab), «Establecer la propuesta de valor» (NEST Program 2025). Archivos de origen: `hackathon-connect/services/dashboard/value-prop.json` y `canvas.json`, `hackathon-connect/PITCH.md` (sección «Propuesta de valor») y `hackathon-connect/SPEC.md` §3–§4. High-concept de entonces: «Tu farmacéutico más cercano, en el celular.» Ahora es paso obligatorio del hackathon-kit (`templates/VALUE-PROP.md`).

## Dudas abiertas
1. **Exención de $1.446/quincena:** si aplica a pagos de importación y cómo se reparte; apagada por defecto.
2. **Momento del DAI y del cobro del ISD** respecto al pago, y numeral cambiario: confirmar con contador o agente de aduanas.
3. **Sin dato público:** corresponsal del wire, comisión/red de Belo, tiempo real del SWIFT COL↔ECU, cambio a COP en el banco receptor, tasa de rechazos o retenciones.
4. **Voz del cliente:** sin entrevista (`docs/EXPERT-CALL.md`). Hay evidencia secundaria de gremios sobre el ISD como costo (`docs/VOZ-CLIENTE.md`); no sustituye hablar con un contador, un agente de aduanas o una pyme, ni cubre comisiones, papeles o demoras del wire.
5. **Economía:** costo IA por consulta `NO MEDIDO`, línea base manual `NO MEDIDO`, ingresos `NO DEFINIDO`.
6. **Cifras del corredor:** USD 1.949M (BCE/Camecol) y USD 1.846,7M FOB (Analdex) son la misma corriente medida por cada país; no se concilian aquí.
