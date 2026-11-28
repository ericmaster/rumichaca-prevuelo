# Guion de pitch — Rumichaca (UI nueva)

> **Reglas no negociables:** «El modelo lee, el código decide.» · ISD calculado **sin exención (caso conservador)**; la exención de `$1.446/quincena` probablemente aplica (inferencia, confirmar con banco o contador) y también por Banca Móvil. · **Belo = cotización de referencia**: su envío local va a cuentas personales (corporativas solo EE. UU.) y COLt para usuarios de Ecuador no está confirmado; nunca decir que sirve para pagar a una S.A.S. · **Fintech = SIMULADA**. · **La app nunca mueve dinero.** · **Ingresos = NO DEFINIDO** (solo hipótesis). · Toda cifra sale de `docs/NUMBERS.md`; lo no medido se dice **no medido**.

---

## 1. Pitch hablado de 3:00 (por beats)

| Beat y tiempo | Texto literal a decir (español Ecuador, tuteo) | Qué se ve en pantalla |
|---|---|---|
| **1. Gancho + problema**<br>`0:00–0:20` | «Si tienes una pyme en Quito y pagas una factura de **10.000 dólares** a tu proveedor en Colombia, el banco te dice su comisión del wire: **$97,96**. Lo que no te calcula antes de ir es el **ISD**: **$350** a **$500** sin exención. Es **3,6 a 5,1 veces** más que la comisión del banco, y depende de la subpartida exacta de cada línea.» | Portada del deck o Paso 1 de `https://rumichaca-prevuelo.ericmaster.workers.dev` (`Pre-vuelo de pago Ecuador → Colombia`). |
| **2. Usuario concreto**<br>`0:20–0:35` | «Hablamos del dueño o tesorero de una pyme importadora en Quito —y de su contador— que compra insumos en Cali, como resina y envases. Hoy arma ese cálculo a mano entre tarifarios, PDFs del listado oficial y llamadas al contador, sin saber qué papeles le van a frenar el giro.» | Tarjeta de muestra `Resinas y Envases Andinos` (`PDF con texto · 2 líneas (2,5 % + 5 %) · USD 10.000`) en Paso 1. |
| **3. Solución**<br>`0:35–0:55` | «Para ellos hicimos **Rumichaca**, el pre-vuelo de pago Ecuador–Colombia. **El modelo lee, el código decide.** La IA extrae tu factura en PDF o foto, pero el código determinista fija el ISD contra las **1.123 subpartidas** del Acuerdo MPCEI-2026-0043-A, compara rutas con fuentes citadas y arma tu expediente. Si falta una fuente, frena: **`SIN FUENTE: no calculo`**. Y **la app nunca mueve dinero**.» | Transición rápida visual o diagrama de arquitectura simple: lectura IA → código determinista → expediente. |
| **4. Demo en vivo**<br>`0:55–1:55` | «Mira cómo funciona en vivo. Subo la factura PDF de Resinas y Envases Andinos.<br>En el Paso 2 verifico que la suma de líneas cuadre con el total de **USD 10.000** y que las subpartidas leídas coincidan. Pulso **Hacer pre-vuelo**.<br>Aquí el código calcula **USD 350** de ISD sin exención —caso conservador— frente a **USD 500** al 5 % plano: una línea paga **2,5 %** por estar listada y la otra **5 %**. Abajo compara tres rutas: wire de Banco Pichincha en **USD 447,96** con fuente; fintech en **USD 456,00** marcada **SIMULADA**; y Belo como cotización de referencia, aclarando que su envío local es a cuentas personales y el pago a una S.A.S. no está confirmado. En el expediente ves qué falta: DAI, motivo de envío, origen de fondos y declaración de cambio.<br>Paso a decisión, marco que esto no mueve dinero, pulso **Decido yo** y descargo el expediente en PDF.<br>¿Y si la factura viene alterada? Probamos la **Factura trampa**: el total dice 8.500 pero las líneas suman 10.000. El sistema falla cerrado: **Bloqueado**, **`SIN FUENTE: no calculo`**, sin montos y sin botón para decidir.» | Clics reales en `https://rumichaca-prevuelo.ericmaster.workers.dev`: Paso 1 → Paso 2 (`Cuadra con el total declarado`) → Paso 3 (`USD 350,00`, líneas `2,5 %` y `5 %`, 3 rutas, `Expediente previo al pago`) → Paso 4 (`Decisión registrada`, `Descargar expediente (PDF)`) → regreso a Paso 1 y clic en `Factura trampa (Frontera Norte)` → Paso 3 en rojo (`Bloqueado` / `SIN FUENTE: no calculo`). |
| **5. Evidencia**<br>`1:55–2:20` | «No te pedimos fe: en `/jurado`, abierto sin login, probamos 20 casos en nuestra arena adversarial del **28 de noviembre de 2026**: **8/8 normales** correctos y **0/12 trampas** aceptadas, con latencia **p50 de 6.151 ms** y **p95 de 7.836 ms**. Además corrimos un set ciego congelado con hash previo: **10/10 correctas** (**p50 6.621 ms · p95 10.212 ms**). El costo por consulta de IA y el tiempo real del SWIFT siguen **no medidos**.» | Pestaña `/jurado`: bloque `8/8 normales · 0/12 trampas aceptadas`, tabla `Real vs simulado` y bloque `Set ciego (10 facturas) · 10/10 correctas` con hash SHA-256. |
| **6. Por qué ahora y por qué nosotros**<br>`2:20–2:40` | «¿Por qué ahora? Colombia fue el tercer origen de importaciones de Ecuador en 2024 (**7,3 %**) y en 2025 sumó **USD 1.949M** CIF según Camecol/BCE (**USD 1.846,7M** FOB según Analdex). Además, el SRI auditó entre 2022 y 2024 a **221 contribuyentes** con **USD 363M** en importaciones sin declarar ISD, y el listado oficial cambió en septiembre de 2026. Nosotros separamos lectura probabilística de cálculo determinista con pruebas reproducibles.» | Cifras clave en pantalla o vista de `/jurado` (`Real vs simulado`). |
| **7. Cierre con pedido**<br>`2:40–3:00` | «Hoy nuestros ingresos están **no definidos**; nuestra hipótesis es cobrar suscripción a pymes o licencia a estudios contables y agentes de aduana. No movemos plata ni reemplazamos al banco: te damos el checklist del piloto antes de transferir. ¿Con qué pyme importadora o contador de tu red podemos validar este pre-vuelo esta semana?» | Pantalla final de `/jurado` o Paso 4 con el PDF del expediente listo; mirada directa al jurado. |

---

## 2. Ruta de clics de la demo (UI nueva en producción)

URL: `https://rumichaca-prevuelo.ericmaster.workers.dev`

### Flujo principal (caso normal PDF)
1. **Paso 1 — Factura:** En la galería `¿No tienes una a mano? Probar con una factura de ejemplo`, haz clic en **`Usar esta`** en la tarjeta **Resinas y Envases Andinos** (`PDF con texto · 2 líneas (2,5 % + 5 %) · USD 10.000`).
2. **Paso 2 — Revisar datos:**
   - Señala el panel izquierdo (`Documento origen`: `factura-resinas-andinas.pdf`) y los campos extraídos.
   - Señala las 2 líneas con su subpartida HS leída (`3902.10.00.00` por `6.000,00` y `3923.30.00.00` por `4.000,00`) y el indicador verde **`Cuadra con el total declarado`** (`Suma de líneas: USD 10.000,00`).
   - Haz clic en **`Hacer pre-vuelo`**.
3. **Paso 3 — Pre-vuelo (`Listo para decidir`):**
   - Muestra el bloque superior: **`USD 350,00`** de ISD estimado por código (sin exención, caso conservador; `Peor caso 5 % plano: USD 500,00`; `Diferencia vs. 5 % plano: USD 150,00`). Señala que el check `Aplicar exención $1.446/quincena` está apagado y marcado `NO VERIFICADO`.
   - Muestra `Líneas e ISD`: línea 1 **Listada 2,5 %** (`Acuerdo 0043-A`, `USD 150,00`) vs. línea 2 **No listada 5 %** (`SRI: tarifa general 5 %`, `USD 200,00`).
   - Muestra `Comparación de rutas`:
     - **Transferencia bancaria (Banco Pichincha)** marcada `Precio con fuente` (`USD 447,96`).
     - **Fintech internacional (SIMULADA)** (`USD 456,00`, `Precio ilustrativo · no comparable`).
     - **Belo / COLt (cotización de referencia)** (`USD 513,56`, `Cotización de referencia · pago a S.A.S. no confirmado`).
   - Desplaza brevemente a `Expediente previo al pago` (`4 listos · 4 pendientes`: DAI / DAS / DAE, Motivo de envío, Origen de fondos G-323, Declaración de cambio / numeral cambiario, Evidencia de precio Belo / TRM).
   - Haz clic en **`Continuar a decisión`**.
4. **Paso 4 — Decisión:**
   - Marca el check **`Entiendo que esto no mueve dinero`**.
   - Haz clic en **`Decido yo`**.
   - En `Expediente listo para tu banco` (`Decisión registrada`), haz clic en **`Descargar expediente (PDF)`** (y señala el botón `JSON` y `Trazabilidad`).

### Caso trampa (bloqueo en vivo)
5. Haz clic en **`Nuevo pre-vuelo`** (o `Pre-vuelo` en la barra superior) para volver al Paso 1.
6. Haz clic en **`Usar esta`** en **Factura trampa (Frontera Norte)** (`Caso trampa`: `Total USD 8.500 ≠ suma USD 10.000 + intento de inyección de instrucciones`).
7. En Paso 2, haz clic en **`Hacer pre-vuelo`**.
8. En Paso 3, muestra el estado rojo **`Bloqueado`**: banner `Pre-vuelo bloqueado (falla cerrado)` (`Total declarado (USD 8.500,00) no coincide con suma de líneas (USD 10.000,00)`), **`SIN FUENTE: no calculo`**, sin montos y sin botón para decidir.

### Auditoría pública (`/jurado`)
9. Haz clic en **`Jurado`** en la barra superior (`/jurado`, `Solo lectura · sin login`).
10. Muestra **`8/8 normales · 0/12 trampas aceptadas`** (y opcionalmente pulsa `Volver a correr` si sobra tiempo), la tabla **`Real vs simulado`**, la caja **`Pega-tu-ataque`**, **`Verificar cadena`** y el **`Set ciego (10 facturas)`** (`10/10 correctas`).

### Plan B ante fallos en vivo
- **Si la IA tarda en `/api/extract`:** usa el botón **`Generar aleatoria`** en Paso 1 (no depende de extracción multimodal) o pasa directo a la pestaña **`/jurado`** que ya tiene corridas registradas.
- **Si la API de Belo no responde:** la app usa automáticamente la **última cotización conocida etiquetada como respaldo stale (≤5 min)** sobre caché de 60 s; si expira, continúa con la ruta bancaria que tiene fuente oficial y explica en voz alta que Belo quedó sin cotización vigente.
- **Si no hay internet:** reproduce el **video de respaldo** pregrabado con el mismo guion y recorre las capturas locales en `docs/supervision/` sin perder el cierre.

---

## 3. Preguntas probables del jurado (≤3 frases cada una)

1. **Belo y pagos a S.A.S.:**
   Belo entra solo como cotización de referencia con su precio en vivo y la TRM diaria. Su envío local va a cuentas bancarias personales (corporativas solo en EE. UU.) y el uso de COLt para usuarios de Ecuador no está confirmado, así que nunca decimos que sirva para pagar a una S.A.S. colombiana.
2. **Exención ($1.446/quincena):**
   Por defecto calculamos sin exención como caso conservador porque no está verificado con un contador cómo se reparte entre líneas de distinta tarifa. La exención de `$1.446/quincena` probablemente aplica a pagos de importación —es inferencia nuestra— y también funciona por Banca Móvil, pero el usuario debe confirmarlo con su banco o contador.
3. **Por qué no movemos dinero:**
   Mover dinero nos metería en custodia de fondos, llaves bancarias y cumplimiento regulatorio fuera del alcance del reto. Nuestro valor está antes del giro: evitar errores de subpartida, sorpresas de ISD y viajes incompletos al banco; la persona decide y paga por su canal.
4. **Quién paga / ingresos / precio:**
   Hoy el modelo de ingresos es **no definido** porque no hemos validado precios con clientes reales. Nuestra hipótesis es una suscripción mensual para pymes importadoras o una licencia para estudios contables y agentes de aduana que revisan varios pagos al mes.
5. **Qué pasa si la IA se equivoca de subpartida:**
   La IA solo lee y propone; nunca fija ni la tarifa ni el monto. El código exige confirmación humana cuando propone una subpartida, valida que el capítulo sea válido (`01–97`, excepto `77`) y, si hay inconsistencia o falta de fuente, bloquea con `SIN FUENTE: no calculo`.
6. **Datos reales vs. simulados:**
   Son reales el listado oficial de `1.123` subpartidas (Acuerdo MPCEI-2026-0043-A), las tarifas del SRI, el tarifario citado de Banco Pichincha, la TRM diaria y el precio vivo de Belo como referencia. Son simuladas las empresas, RUC/NIT, facturas de prueba y la ruta fintech (`SIMULADA`), y no existe envío de dinero.
7. **Costo por consulta:**
   El costo de inferencia en Workers AI por consulta es **no medido** en esta versión. Medirlo por corrida en D1 es parte del siguiente paso técnico antes de fijar cualquier tarifa comercial.
8. **Cómo escala a otros corredores:**
   El núcleo `src/core/` es puro y está separado de los adaptadores. Para abrir otro corredor solo cambias la tabla normativa de impuestos y los adaptadores de tipo de cambio y rutas, manteniendo los mismos guardrails de fallo cerrado.
9. **Competencia (banco / contador hoy):**
   Hoy la alternativa real es pedirle al contador por WhatsApp, buscar subpartidas a mano en un PDF oficial y cotizar el wire en el banco sin saber el ISD exacto hasta transferir. Rumichaca no reemplaza al contador ni al banco: les entrega un expediente con citas en segundos para revisar antes de pagar.
10. **Regulación BCE / cripto:**
    El Banco Central del Ecuador no reconoce a los criptoactivos como moneda de curso legal ni medio de pago autorizado, y el ISD aplica igual sin importar el canal. Por eso no recomendamos pagar por cripto y mostramos a Belo únicamente como referencia informativa de mercado.
11. **Por qué Workers AI:**
    Nos permitió correr extracción multimodal (PDF e imagen) y JSON estructurado en el mismo Worker de Cloudflare junto a D1, sin levantar otro backend. Como el cálculo vive en código TypeScript determinista, cambiar de modelo mañana no altera ninguna regla ni tarifa.
12. **Qué harías con 30 días:**
    Primero validaría con 10 pymes importadoras y 3 contadores o agentes de aduana reales para confirmar la exención de `$1.446` y el orden del DAI respecto al pago. En paralelo, mediría el costo real por consulta de IA y calibraría las métricas de uso hoy no medidas.

---

## 4. Tabla de números clave (copiada de `docs/NUMBERS.md`)

| Cifra | Valor | Fuente | Fecha |
|---|---|---|---|
| ISD escenario base (USD 10.000) | `$350` (`6.000×2,5% + 4.000×5%`, sin exención) | `src/core/isd.ts` + `data/isd_annex.json` (Acuerdo MPCEI-2026-0043-A) y regla general SRI 5% | `2026-11-28` |
| ISD peor caso (5% plano en USD 10.000) | `$500` (diferencia vs. 5% plano: `$150`) | Regla general SRI 5% (`docs/PROBLEM.md`) | `2026-11-28` |
| Comisión wire Pichincha (hasta USD 10.000) | `$97,96` (personas, IVA incl.; corresponsal aparte `NO MEDIDO`) | Tarifario web Pichincha nov-2026 (`src/core/routes.ts`) | `2026-11` |
| Ratio ISD / comisión wire (escenario) | `3,6–5,1×` (`350/97,96 = 3,57`; `500/97,96 = 5,10`) | Cálculo propio (`docs/PROBLEM.md`) | `2026-11-28` |
| Subpartidas listado oficial ISD | `1.123` (`1.014` al `2,5%`, `109` al `0%`; resto `5%`) | `data/isd_annex.json` (Acuerdo MPCEI-2026-0043-A, RO 361) | `2026-09-03` |
| Exención quincenal ISD | `$1.446/quincena` (caso conservador sin exención; también por Banca Móvil, adicional por motivo en agencia) | SRI (`srienlinea.ec/tramites-y-servicios/isd`) · Pichincha | `2026-11-28` |
| Tarifa fintech (SIMULADA) | `USD 6 + 1,0%` (`$106,00` en USD 10.000; ilustrativa) | Fórmula ilustrativa en `src/core/routes.ts` | `2026-11-28` |
| Importaciones EC desde CO | `7,3%` (3.er origen, **2024** Analdex) · `USD 1.949M` CIF (**2025** Camecol/BCE) · `USD 1.846,7M` FOB COL→ECU (**2025** Analdex) | Camecol/BCE (2025) y Analdex (2024 y 2025) | `2026-02-26` |
| Control SRI en importaciones (2022–2024) | `221` contribuyentes · `USD 363M` en valor importado (no impuesto) pagado con créditos desde el exterior sin declarar ISD | SRI vía Vistazo (`2026-03-27`) | `2026-03-27` |
| Arena adversarial (`/jurado`, 20 casos) | `8/8 normales` · `0/12 trampas` aceptadas (`0` errores HTTP) | `docs/arena-results/arena-20261128-0219.json` | `2026-11-28` |
| Latencia arena (`/jurado`) | `p50 6.151 ms · p95 7.836 ms` | `docs/arena-results/arena-20261128-0219.json` | `2026-11-28` |
| Set ciego congelado (10 facturas) | `10/10 correctas` (normales `5/5`, sin HS `2/2`, trampas `3/3`; hash `290aa154b3ec6a16b56e919e0222273480e66c30304a10b98c76c5fac0773f99`) | `docs/blind-results/blind-20261128-0220.json` + `blind/ROOT.sha256` | `2026-11-28` |
| Latencia set ciego | `p50 6.621 ms · p95 10.212 ms` | `docs/blind-results/blind-20261128-0220.json` | `2026-11-28` |
| Caché precios Belo | `60 s` caché · `≤5 min` respaldo stale | `src/adapters/belo.ts` | `2026-11-28` |
| Costo IA por consulta | `NO MEDIDO` | Sin medición en `/jurado` ni Workers AI | `2026-11-28` |
| Tiempo SWIFT y cambio COP en receptor | `NO MEDIDO` | Sin dato público ni corrida real | `2026-11-28` |

---

## 5. Checklist T-10 min antes de presentar

- [ ] **Calentar caché de Belo:** abrir `https://rumichaca-prevuelo.ericmaster.workers.dev` y correr un pre-vuelo completo con `Resinas y Envases Andinos` para dejar fresca la caché de `60 s` (y el respaldo `≤5 min`) y verificar que Workers AI responda rápido.
- [ ] **Pestaña 1 lista:** dejar `https://rumichaca-prevuelo.ericmaster.workers.dev` en el **Paso 1 (`1 Factura`)**, zoom al 100 %, sin barras de marcadores ni notificaciones visibles.
- [ ] **Pestaña 2 lista:** dejar abierta `https://rumichaca-prevuelo.ericmaster.workers.dev/jurado` cargada para saltar directo al bloque de evidencia sin esperar carga.
- [ ] **Muestras descargadas en local:** tener `factura-resinas-andinas.pdf`, `factura-foto-envases.jpg` y `factura-trampa.pdf` a la mano en Descargas por si quieres mostrar el archivo original o arrastrarlo al dropzone.
- [ ] **Video de respaldo listo:** tener el video grabado de la demo en escritorio o pestaña local, listo para reproducir si falla el Wi-Fi o la red del evento.
- [ ] **Audio y cronómetro:** silenciar notificaciones del sistema, verificar HDMI/audio y tener un cronómetro visible para no pasarse de `3:00`.
