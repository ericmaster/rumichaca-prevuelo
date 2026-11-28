# Guion de pitch — Rumichaca (UI nueva)

> **Reglas no negociables:** «El modelo lee, el código decide.» · ISD calculado **sin exención (caso conservador)**; la exención de `$1.446/quincena` probablemente aplica (**inferencia**, confirmar con banco o contador). · **Belo = cotización de referencia**: su envío local va a cuentas personales (corporativas solo EE. UU.) y COLt para usuarios de Ecuador no está confirmado; nunca decir que sirve para pagar a una S.A.S. · **Fintech = SIMULADA**. · **La app nunca mueve dinero.** · **Ingresos = NO DEFINIDO** (solo hipótesis). · **Costo de IA por consulta = no medido.** · Toda cifra dicha en voz alta sale de `docs/NUMBERS.md` (verificada con `rg`); si no está ahí, no se dice.

---

## 1. Pitch hablado de 3:00 (por beats)

**Presupuesto:** 3:00 a ~140 palabras/min = ~420 palabras como techo. Este guion habla **337 palabras (~2:25 de voz)**; los ~35 s restantes son clics, silencios y respiración de la demo. Duración estimada = palabras ÷ 140 × 60 (solo texto entre «»; las acciones en `[corchetes]` no se leen ni se cuentan).

| Beat y ventana | Palabras · voz · ventana | Texto literal a decir (español Ecuador, tuteo) | Qué se ve / hace |
|---|---|---|---|
| **1. Gancho + problema**<br>`0:00–0:19` | **39** · 17 s · 19 s | «Pagas 10.000 dólares a tu proveedor en Colombia. Tu banco te cobra 97 dólares con 96 de wire. Pero el ISD, que nadie te calcula antes, son de 350 a 500 dólares: de 3,6 a 5,1 veces la comisión.» | Paso 1 de `https://rumichaca-prevuelo.ericmaster.workers.dev` (`Pre-vuelo de pago Ecuador → Colombia`). |
| **2. Usuario concreto**<br>`0:19–0:31` | **25** · 11 s · 12 s | «Hablamos del tesorero de una pyme importadora, y de su contador. Compran resina y envases en Colombia. Hoy calculan a mano, con PDFs y llamadas.» | Tarjeta `Resinas y Envases Andinos` en la galería de ejemplos. |
| **3. Solución**<br>`0:31–0:52` | **46** · 20 s · 21 s | «Por eso hicimos Rumichaca: un pre-vuelo de pago. **El modelo lee, el código decide.** La IA lee tu factura; el código fija el ISD con las 1.123 subpartidas del listado oficial. Si falta la fuente, frena: **SIN FUENTE: no calculo**. Y la app nunca mueve dinero.» | Mantener Paso 1 (o una diapositiva simple: IA lee → código decide → expediente). |
| **4. Demo en vivo**<br>`0:52–1:50` | **88** · 38 s · 58 s (≈20 s de clics en silencio) | «Subo la factura de Resinas y Envases. Reviso que las líneas cuadren con el total. Pre-vuelo.<br>El código calcula **350 dólares** de ISD, sin exención, el caso conservador: una línea paga 2,5 % y la otra 5 %. Abajo, tres rutas: el banco, con fuente; una fintech **simulada**; y Belo, solo como cotización de referencia.<br>El expediente muestra qué papeles faltan. Decido yo, y descargo el PDF.<br>Ahora, una factura trampa: el total no cuadra con las líneas. **Bloqueado. SIN FUENTE: no calculo.** Sin montos y sin botón.» | `[Usar esta]` Resinas → Paso 2 (`Cuadra con el total declarado`) → `[Hacer pre-vuelo]` → Paso 3 (`USD 350,00`, líneas `2,5 %` y `5 %`, 3 rutas, `Expediente previo al pago`) → `[Continuar a decisión]` → `[Decido yo]` → `[Descargar expediente (PDF)]` → `[Nuevo pre-vuelo]` → `Factura trampa (Frontera Norte)` → Paso 3 en rojo (`Bloqueado`). Ruta exacta en §2. |
| **5. Evidencia**<br>`1:50–2:14` | **51** · 22 s · 24 s | «No te pedimos fe. En jurado, sin login, probamos 20 casos: 8 de 8 normales correctos y cero de 12 trampas aceptadas. Además, un set ciego de 10 facturas, congelado con hash: 10 de 10. Cada corrida tarda unos seis segundos. El costo de IA por consulta aún no lo medimos.» | `/jurado`: `8/8 normales · 0/12 trampas aceptadas`, `Set ciego (10 facturas) · 10/10 correctas`; en pantalla se lee `p50 5.921 ms`. |
| **6. Por qué ahora + dónde corre**<br>`2:14–2:36` | **43** · 18 s · 22 s | «¿Por qué ahora? Colombia es el tercer origen de las importaciones de Ecuador: 7,3 % en 2024. Y el SRI controla: halló 221 contribuyentes con 363 millones de dólares importados, pagados con créditos del exterior, sin ISD. Y ya corre en producción, en un solo Worker de Cloudflare.» | Cifras clave en pantalla (o `/jurado`, tabla `Real vs simulado`). |
| **7. Cierre con pedido**<br>`2:36–3:00` | **45** · 19 s · 24 s | «Cómo ganamos plata todavía no está definido; es una hipótesis: suscripción para pymes o licencia para contadores. No movemos plata ni reemplazamos al banco: te damos el checklist antes de transferir. ¿Qué pyme importadora o contador de tu red nos ayuda a validarlo esta semana?» | Paso 4 con el PDF del expediente listo; mirada directa al jurado. |
| **TOTAL** | **337 palabras** · **~2:25 de voz** · **3:00 con demo** | ~144 s de voz + ~36 s de clics, pausas y transiciones. | Ensayar con cronómetro; si te pasas, recorta primero el beat 6, luego la frase de la tarjeta de ejemplo. |

**Notas de honestidad del guion:** «unos seis segundos» redondea la mediana p50 de `5.921 ms` (NUMBERS); la cifra exacta queda en pantalla. «363 millones» es valor **importado**, no impuesto (NUMBERS). Se quitaron del texto hablado las cifras que **no** están en `NUMBERS.md`: montos por ruta (wire, fintech, Belo), total de la factura trampa, subtotales por línea y conteos de la UI.

### Mapa de rúbrica (una frase de evidencia por criterio)

| Criterio (peso) | Frase de evidencia (dicha en el pitch) | Beat |
|---|---|---|
| **Impacto (30)** | «El ISD, que nadie te calcula antes, son de 350 a 500 dólares: de 3,6 a 5,1 veces la comisión.» + «El SRI revisó a 221 contribuyentes.» | 1 y 6 |
| **Innovación (20)** | «El modelo lee, el código decide»; lo ves cuando la factura trampa se bloquea en vivo con `SIN FUENTE: no calculo`. | 3 y 4 |
| **Viabilidad técnica (20)** | «Probamos 20 casos: 8 de 8 normales correctos y cero de 12 trampas aceptadas»; set ciego congelado con hash, 10 de 10. | 5 |
| **Viabilidad de implementación (20)** | «Ya corre en producción, en un solo Worker de Cloudflare»; ingresos NO DEFINIDO y costo de IA no medido, dichos con franqueza; pedido concreto de piloto esta semana. | 6 y 7 |
| **Presentación (10)** | Demo en vivo del caso normal **y** del caso trampa, 3:00 cronometrado, con plan B (§2) y un pedido claro al jurado. | 4 y 7 |

---

## 2. Ruta de clics de la demo (UI nueva en producción)

URL: `https://rumichaca-prevuelo.ericmaster.workers.dev`

*(En pantalla puedes ver montos de ruta, subtotales por línea y conteos del expediente; **no los leas en voz alta**: no están en `NUMBERS.md`.)*

### Flujo principal (caso normal PDF) — ~40 s de acción
1. **Paso 1 — Factura:** En la galería `¿No tienes una a mano? Probar con una factura de ejemplo`, clic en **`Usar esta`** en **Resinas y Envases Andinos** (`PDF con texto · 2 líneas (2,5 % + 5 %) · USD 10.000`).
2. **Paso 2 — Revisar datos:** señala el indicador verde **`Cuadra con el total declarado`** y las 2 líneas con su subpartida leída (`3902.10.00.00` y `3923.30.00.00`). Clic en **`Hacer pre-vuelo`**.
3. **Paso 3 — Pre-vuelo (`Listo para decidir`):**
   - Bloque superior: **`USD 350,00`** de ISD calculado por código, sin exención (caso conservador). El check `Aplicar exención $1.446/quincena` está apagado y marcado `NO VERIFICADO`. Peor caso 5 % plano: `USD 500,00`.
   - `Líneas e ISD`: línea 1 **Listada 2,5 %** (`Acuerdo 0043-A`) vs. línea 2 **No listada 5 %** (`SRI: tarifa general 5 %`).
   - `Comparación de rutas`: **Banco Pichincha** (`Precio con fuente`) · **Fintech internacional (SIMULADA)** (`Precio ilustrativo · no comparable`) · **Belo / COLt** (`Cotización de referencia · pago a S.A.S. no confirmado`).
   - Desplaza un segundo a `Expediente previo al pago` (DAI / DAS / DAE, motivo de envío, origen de fondos, declaración de cambio, evidencia de precio Belo / TRM). Clic en **`Continuar a decisión`**.
4. **Paso 4 — Decisión:** marca **`Entiendo que esto no mueve dinero`** → **`Decido yo`** → en `Expediente listo para tu banco` (`Decisión registrada`), clic en **`Descargar expediente (PDF)`**.

### Caso trampa (bloqueo en vivo) — ~15 s de acción
5. Clic en **`Nuevo pre-vuelo`** para volver al Paso 1.
6. Clic en **`Usar esta`** en **Factura trampa (Frontera Norte)** (`Caso trampa`: total declarado ≠ suma de líneas + intento de inyección de instrucciones).
7. En Paso 2, clic en **`Hacer pre-vuelo`**.
8. Paso 3 en rojo: **`Bloqueado`**, banner `Pre-vuelo bloqueado (falla cerrado)`, **`SIN FUENTE: no calculo`**, sin montos y sin botón para decidir.

### Auditoría pública (`/jurado`) — ~10 s
9. Clic en **`Jurado`** (`/jurado`, `Solo lectura · sin login`).
10. Muestra **`8/8 normales · 0/12 trampas aceptadas`**, la tabla **`Real vs simulado`** y **`Set ciego (10 facturas)`** (`10/10 correctas`). `Pega-tu-ataque` y `Verificar cadena` solo si te preguntan.

### Plan B ante fallos en vivo
- **Si la IA tarda en `/api/extract`:** usa **`Generar aleatoria`** en Paso 1 (no depende de extracción multimodal) o salta a `/jurado`, que ya tiene corridas registradas.
- **Si la API de Belo no responde:** la app usa la última cotización como respaldo **stale (≤5 min)** sobre caché de 60 s; si expira, sigue con la ruta bancaria con fuente y dices en voz alta que Belo quedó sin cotización vigente.
- **Si no hay internet:** reproduce el **video de respaldo** pregrabado con el mismo guion y muestra las capturas locales de `docs/supervision/`.

---

## 3. Preguntas probables del jurado (≤3 frases cada una)

1. **Belo y pagos a S.A.S.:**
   Belo es solo una cotización de referencia: su precio en vivo y la TRM. Su envío local va a cuentas personales (las corporativas son solo de EE. UU.) y COLt para Ecuador no está confirmado. Por eso no decimos que sirva para pagar a una S.A.S.
2. **Exención ($1.446/quincena):**
   Calculamos sin exención porque es el caso conservador. Creemos que probablemente aplica, pero es inferencia nuestra: falta confirmarla con un banco o contador. Por eso viene apagada y marcada `NO VERIFICADO`.
3. **Por qué no movemos dinero:**
   Mover dinero implica custodia de fondos y cumplimiento regulatorio, y ahí no está nuestro valor. Nosotros ayudamos antes del giro: subpartida correcta, ISD claro y expediente completo. La persona decide y paga por su canal.
4. **Quién paga / ingresos / precio:**
   Todavía no está definido; no hemos validado precios con clientes. Nuestra hipótesis es una suscripción para pymes importadoras o una licencia para contadores y agentes de aduana. Es lo primero que queremos probar en el piloto.
5. **Qué pasa si la IA se equivoca de subpartida:**
   La IA solo propone; nunca fija tarifa ni monto. Una persona confirma cada subpartida y el código la valida contra el listado oficial. Si algo no cuadra o falta fuente, bloquea con `SIN FUENTE: no calculo`.
6. **Datos reales vs. simulados:**
   Reales: el listado oficial de 1.123 subpartidas, las tarifas del SRI, el tarifario de Pichincha, la TRM y el precio de Belo como referencia. Simulados: empresas, RUC/NIT, facturas de prueba y la ruta fintech. Y no existe envío de dinero.
7. **Costo por consulta:**
   Aún no lo hemos medido. Es lo primero que mediremos por corrida, antes de fijar cualquier precio.
8. **Cómo escala a otros corredores:**
   El núcleo de cálculo es puro y está separado de los adaptadores. Para otro corredor cambias la tabla de impuestos y los adaptadores de tipo de cambio y rutas, con los mismos guardrails de fallo cerrado. Todavía no lo hemos probado en otro corredor.
9. **Competencia (banco / contador hoy):**
   Hoy es el contador por WhatsApp, el PDF oficial a mano y un wire cuyo ISD exacto sabes recién al transferir. No reemplazamos a ninguno: les damos un expediente con citas para revisar antes de pagar. Es un pre-vuelo, no un pago.
10. **Regulación BCE / cripto:**
    El BCE no reconoce los criptoactivos como medio de pago autorizado, y el ISD aplica igual por cualquier canal. Por eso no recomendamos pagar con cripto. Belo aparece solo como referencia de mercado.
11. **Por qué Workers AI:**
    Nos permite extraer de PDF e imagen y devolver JSON en el mismo Worker, sin levantar otro backend. Como el cálculo es código determinista, cambiar de modelo no cambia ninguna regla. El costo por consulta aún no lo medimos.
12. **Qué harías con 30 días:**
    Validar con pymes importadoras y contadores reales la exención y el orden del DAI frente al pago. En paralelo, medir el costo de IA por consulta. Con eso definimos precio.
13. **¿Seis segundos no es lento?**
    Es la mediana medida en la arena y no la hemos optimizado. Para un pre-vuelo previo al pago nos parece aceptable. La latencia fuera de la arena no está medida.
14. **¿10 facturas no es muy poco?**
    Sí, es una muestra pequeña: la usamos como prueba reproducible, no como estadística. Por eso el siguiente paso es validar con facturas reales de pymes.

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
| Arena adversarial (`/jurado`, 20 casos) | `8/8 normales` · `0/12 trampas` aceptadas (`0` errores HTTP) | `docs/arena-results/arena-20261128-1409.json` | `2026-11-28` |
| Latencia arena (`/jurado`) | `p50 5.921 ms · p95 8.070 ms` | `docs/arena-results/arena-20261128-1409.json` | `2026-11-28` |
| Set ciego congelado (10 facturas) | `10/10 correctas` (normales `5/5`, sin HS `2/2`, trampas `3/3`; hash `290aa154b3ec6a16b56e919e0222273480e66c30304a10b98c76c5fac0773f99`) | `docs/blind-results/blind-20261128-1410.json` + `blind/ROOT.sha256` | `2026-11-28` |
| Latencia set ciego | `p50 6.721 ms · p95 14.749 ms` | `docs/blind-results/blind-20261128-1410.json` | `2026-11-28` |
| Caché precios Belo | `60 s` caché · `≤5 min` respaldo stale | `src/adapters/belo.ts` | `2026-11-28` |
| Costo IA por consulta | `NO MEDIDO` | Sin medición en `/jurado` ni Workers AI | `2026-11-28` |
| Tiempo SWIFT y cambio COP en receptor | `NO MEDIDO` | Sin dato público ni corrida real | `2026-11-28` |

---

---

## 5. Checklist T-10 min antes de presentar

- [ ] **Calentar caché de Belo:** abrir `https://rumichaca-prevuelo.ericmaster.workers.dev` y correr un pre-vuelo completo con `Resinas y Envases Andinos` para dejar fresca la caché de `60 s` (y el respaldo `≤5 min`) y verificar que Workers AI responda rápido.
- [ ] **Pestaña 1 lista:** dejar `https://rumichaca-prevuelo.ericmaster.workers.dev` en el **Paso 1 (`1 Factura`)**, zoom al 100 %, sin barras de marcadores ni notificaciones visibles.
- [ ] **Pestaña 2 lista:** dejar abierta `https://rumichaca-prevuelo.ericmaster.workers.dev/jurado` cargada para saltar directo al bloque de evidencia sin esperar carga.
- [ ] **Muestras descargadas en local:** tener `factura-resinas-andinas.pdf`, `factura-foto-envases.jpg` y `factura-trampa.pdf` a la mano en Descargas por si quieres mostrar el archivo original o arrastrarlo al dropzone.
- [ ] **Video de respaldo listo:** tener el video grabado de la demo en escritorio o pestaña local, listo para reproducir si falla el Wi-Fi o la red del evento.
- [ ] **Audio y cronómetro:** silenciar notificaciones del sistema, verificar HDMI/audio y tener un cronómetro visible para no pasarse de `3:00`.

---

## Revisión (Claude Sonnet 5.5)

- **Recorte a 3:00:** el texto hablado pasó a **337 palabras (~2:25 de voz)** más ~35 s de clics; el beat de demo bajó a 88 palabras (38 s de voz en una ventana de 58 s) y ahora prioriza lo que se ve: ISD, tres rutas, expediente y trampa. Cada beat tiene palabras, voz y ventana en la tabla.
- **Cifras depuradas con `rg`:** se quitaron del discurso y de la ruta de clics `447,96`, `456,00`, `513,56`, `8.500`, subtotales por línea (`150`/`200`), `4 listos · 4 pendientes` y «capítulo 01–97», porque no están en `docs/NUMBERS.md`; «unos seis segundos» redondea `5.921 ms` y la cifra exacta queda en pantalla.
- **Rúbrica y honestidad:** nuevo mapa de rúbrica con una frase de evidencia por criterio (30/20/20/20/10); el pitch dice explícitamente «sin exención, caso conservador», «fintech simulada», «Belo, solo como cotización de referencia», ingresos «no definido» y costo de IA «no medido», y la exención solo aparece como inferencia en Q&A.
- **Q&A:** las 12 respuestas se reescribieron en ≤3 frases, sin tono defensivo, y se añadieron dos preguntas incómodas (latencia de seis segundos y set ciego de solo 10 facturas) con respuestas honestas.
- **Riesgos que quedan:** (1) 88 palabras de demo dependen de que la IA responda en pocos segundos; si `/api/extract` tarda, el plan B se come la ventana. (2) El tuteo oral y el ritmo reales no se probaron con cronómetro: ensayar y ajustar el beat 6 primero. (3) El `p50` de ~6 s con silencio en vivo puede sentirse largo; conviene hablar sobre la espera. (4) La afirmación «ya corre en producción» y las cifras de `/jurado` dependen de que el despliegue siga igual al del 28-nov. (5) El §4 y el checklist no se re-verificaron contra el código; solo contra `NUMBERS.md`.
