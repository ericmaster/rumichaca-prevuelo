# Guion de pitch: Rumichaca

> **Reglas no negociables:** "El modelo lee, el código decide, la persona decide." · ISD calculado **sin exención (caso conservador)**; la exención de `$1.446/quincena` es inferencia y debe confirmarse con banco o contador. · **Belo = cotización de referencia** (envío local a cuentas personales; pago a S.A.S. y COLt para Ecuador no confirmados). · **Fintech = SIMULADA**. · **La app nunca mueve dinero.** · **Ingresos = NO DEFINIDO** (se valida en el piloto). · **Costo de IA por consulta = NO MEDIDO.** · Toda cifra dicha en voz alta sale de `docs/NUMBERS.md`.

---

## 1. Pitch hablado de 3:00 (por beats)

**Presupuesto:** 3:00 a ~110 palabras/min = ~330 palabras máximo si no hubiera pausas. Este guion habla **210 palabras (~1:55 de voz)** y deja **~65 s** para clics, espera de extracción y silencios. Duración de voz = `palabras / 110 * 60` (solo texto entre «»; las acciones en `[corchetes]` no se leen).

| Beat y ventana | Palabras · voz · ventana | Texto literal a decir (español Ecuador, tuteo) | Qué se ve / hace |
|---|---|---|---|
| **1. Gancho y problema**<br>`0:00 a 0:20` | **33** · 18 s · 20 s | «Pagas 10.000 dólares a Colombia. El banco cobra 97 dólares con 96 de wire. El ISD, que nadie calcula antes, son de 350 a 500 dólares: de 3,6 a 5,1 veces la comisión.» | Paso 1 en `https://rumichaca-prevuelo.ericmaster.workers.dev`. |
| **2. Usuario y solución**<br>`0:20 a 0:46` | **37** · 20 s · 26 s | «Una pyme y su contador hoy calculan esto a mano. En Rumichaca el modelo lee la factura y el código fija el ISD con 1.123 subpartidas oficiales. Sin fuente frena: SIN FUENTE: no calculo. Nunca mueve dinero.» | Tarjeta `Resinas y Envases Andinos` en Paso 1. |
| **3. Demo en vivo**<br>`0:46 a 1:54` | **50** · 27 s · 68 s (≈41 s de clics) | «Subo Resinas y Envases Andinos. Cuadra el total. Pre-vuelo. El código calcula 350 dólares sin exención, caso conservador: 2,5 % y 5 %. Abajo tres rutas: banco, fintech simulada y Belo como cotización de referencia. Decido yo y descargo el PDF. Ahora una factura trampa: bloqueado, SIN FUENTE: no calculo.» | `[Usar esta]` Resinas → `[Hacer pre-vuelo]` → `[Continuar a decisión]` → `[Decido yo]` → `[Descargar expediente (PDF)]` → `[Nuevo pre-vuelo]` → `Factura trampa` → Paso 3 en rojo. |
| **4. Evidencia y set ciego**<br>`1:54 a 2:22` | **39** · 21 s · 28 s | «En jurado, sin login, corrimos 20 casos: 8 de 8 normales y 0 de 12 trampas aceptadas. El set ciego con hash dio 10 de 10. Tarda unos seis segundos. El costo de IA por consulta no está medido.» | `/jurado`: `8/8 normales · 0/12 trampas aceptadas` y `10/10 correctas`. |
| **5. Por qué ahora y producción**<br>`2:22 a 2:38` | **19** · 10 s · 16 s | «El SRI revisó a 221 contribuyentes por pagos externos sin ISD. Rumichaca ya corre en producción en Cloudflare Workers.» | Tabla `Real vs simulado` en `/jurado`. |
| **6. Cierre y pedido**<br>`2:38 a 3:00` | **32** · 18 s · 22 s | «El modelo lee, el código decide, la persona decide. Ingresos aún no definidos; los validamos en el piloto. ¿Qué pyme importadora o contador de tu red nos ayuda a probarlo esta semana?» | Paso 4 con PDF listo; mirada al jurado. |
| **TOTAL** | **210 palabras** · **1:55 de voz** · **3:00 total** | ~115 s de voz + ~65 s de clics y pausas. | Si te atrasas en demo, recorta el beat 5. |

### Mapa de rúbrica

| Criterio (peso) | Evidencia dicha en el pitch | Beat |
|---|---|---|
| **Impacto (30)** | ISD de $350 a $500 frente a $97,96 de wire; 221 contribuyentes revisados por el SRI. | 1 y 5 |
| **Innovación (20)** | El modelo lee y el código decide; la factura trampa bloquea en vivo con `SIN FUENTE: no calculo`. | 2 y 3 |
| **Viabilidad técnica (20)** | 8/8 normales y 0/12 trampas aceptadas; set ciego con hash 10/10. | 4 |
| **Viabilidad de implementación (20)** | Corre en Cloudflare Workers; ingresos NO DEFINIDO y costo IA NO MEDIDO; pedido de piloto. | 4, 5 y 6 |
| **Presentación (10)** | Demo en vivo normal y trampa dentro de 3:00, con plan B y pedido directo. | 3 y 6 |

---

## 2. Ruta de clics de la demo

URL: `https://rumichaca-prevuelo.ericmaster.workers.dev`

1. **Paso 1 (Factura):** clic en `Usar esta` en **Resinas y Envases Andinos**.
2. **Paso 2 (Revisar datos):** señala `Cuadra con el total declarado` y clic en `Hacer pre-vuelo`.
3. **Paso 3 (Pre-vuelo):** señala `USD 350,00` sin exención (peor caso `USD 500,00`), las 3 rutas (Pichincha, Fintech SIMULADA, Belo referencia) y el expediente. Clic en `Continuar a decisión`.
4. **Paso 4 (Decisión):** marca `Entiendo que esto no mueve dinero` → `Decido yo` → `Descargar expediente (PDF)`.
5. **Caso trampa:** `Nuevo pre-vuelo` → `Usar esta` en **Factura trampa (Frontera Norte)** → `Hacer pre-vuelo` → Paso 3 en rojo (`SIN FUENTE: no calculo`).
6. **Auditoría (`/jurado`):** muestra `8/8 normales · 0/12 trampas aceptadas`, `10/10` set ciego y `Real vs simulado`.

### Plan B ante fallos en vivo

- **Si `/api/extract` tarda:** usa `Generar aleatoria` en Paso 1 o abre `/jurado`.
- **Si la API de Belo no responde:** la app sirve la última cotización guardada en D1/memoria de cualquier antigüedad con su etiqueta de edad; si nunca hubo precio, muestra `SIN FUENTE` en Belo y sigues con la ruta bancaria.
- **Si no hay internet:** reproduce `/video` pregrabado o las capturas locales de `docs/supervision/`.

---

## 3. Preguntas probables del jurado

1. **Belo y pagos a S.A.S.:** Belo es solo cotización de referencia. Su envío local va a cuentas personales y COLt para Ecuador no está confirmado; no decimos que sirva para pagar a una S.A.S.
2. **Exención ($1.446/quincena):** Calculamos sin exención como caso conservador. Es una inferencia nuestra y viene apagada (`NO VERIFICADO`) hasta confirmar con banco o contador.
3. **Por qué no movemos dinero:** Custodiar fondos exige licencia y cumplimiento regulatorio. Nuestro valor está antes del giro: subpartida, ISD y expediente completo.
4. **Ingresos y precio:** Modelo de ingresos: NO DEFINIDO. La hipótesis es suscripción para pymes o licencia para contadores, por validar en el piloto.
5. **Error de la IA en subpartidas:** La IA solo propone. La persona confirma y el código valida contra las 1.123 subpartidas; si no cuadra, bloquea con `SIN FUENTE: no calculo`.
6. **Datos reales vs. simulados:** Reales: tabla ISD oficial, norma SRI, tarifario Pichincha, TRM diaria y Belo de referencia. Simulados: empresas, facturas y ruta fintech. Envío de dinero no existe.
7. **Costo por consulta:** NO MEDIDO. Será lo primero que midamos antes de fijar precio.
8. **Escalar a otros corredores:** `src/core` es puro y está separado de los adaptadores. Otro corredor cambia tabla tributaria y adaptadores de ruta con los mismos guardrails.
9. **Competencia actual:** Hoy es el contador por WhatsApp, PDFs a mano y transferencia sin ver el ISD previo. Entregamos el expediente listo antes de ir al banco.
10. **Cripto y BCE:** El BCE no autoriza criptoactivos como medio de pago y el ISD aplica igual. Belo figura solo como referencia de mercado.
11. **Por qué Workers AI:** Permite extraer PDF e imagen en el mismo Worker sin otro backend. Cambiar de modelo no altera las reglas porque el cálculo es determinista.
12. **Próximos 30 días:** Validar subpartidas reales y exención con una pyme importadora y un contador, y medir el costo de IA por consulta.

---

## 4. Números verificados (`docs/NUMBERS.md`)

| Cifra | Valor | Fuente | Fecha |
|---|---|---|---|
| ISD base (USD 10.000) | `$350` (`6.000×2,5% + 4.000×5%`, sin exención) | `src/core/isd.ts` + `data/isd_annex.json` | `2026-11-28` |
| ISD 5% plano (USD 10.000) | `$500` (diferencia `$150`) | Regla general SRI 5% | `2026-11-28` |
| Wire Pichincha (≤USD 10.000) | `$97,96` (personas, IVA incl.; corresponsal `NO MEDIDO`) | Tarifario Pichincha nov-2026 | `2026-11` |
| Ratio ISD / wire | `3,6 a 5,1×` | Cálculo propio (`docs/PROBLEM.md`) | `2026-11-28` |
| Listado oficial ISD | `1.123` subpartidas (`1.014` al `2,5%`, `109` al `0%`) | Acuerdo MPCEI-2026-0043-A (RO 361) | `2026-09-03` |
| Exención quincenal ISD | `$1.446/quincena` (caso conservador sin exención) | SRI · Pichincha | `2026-11-28` |
| Tarifa fintech (SIMULADA) | `USD 6 + 1,0%` (`$106,00` en USD 10.000) | Fórmula ilustrativa `src/core/routes.ts` | `2026-11-28` |
| Importaciones EC desde CO | `7,3%` (2024, Analdex) · `USD 1.949M` CIF (2025, Camecol/BCE) | Analdex / Camecol / BCE | `2026-02-26` |
| Control SRI (2022 a 2024) | `221` contribuyentes · `USD 363M` importados sin ISD | SRI vía Vistazo | `2026-03-27` |
| Arena (`/jurado`, 20 casos) | `8/8 normales` · `0/12 trampas` (`p50 5.921 ms · p95 8.070 ms`) | `docs/arena-results/arena-20261128-1409.json` | `2026-11-28` |
| Set ciego (10 facturas) | `10/10 correctas` (`p50 6.721 ms · p95 14.749 ms`) | `docs/blind-results/blind-20261128-1410.json` + `blind/ROOT.sha256` | `2026-11-28` |
| Precios Belo | Vivo + caché `60 s` + última guardada con edad (o `SIN FUENTE`) | `src/adapters/prices.ts` | `2026-11-28` |
| Costo IA por consulta | `NO MEDIDO` | Sin medición | `2026-11-28` |

---

## 5. Checklist T-10 min

- [ ] **Calentar caché:** correr un pre-vuelo con `Resinas y Envases Andinos` en producción.
- [ ] **Pestaña 1:** `https://rumichaca-prevuelo.ericmaster.workers.dev` en Paso 1, zoom 100 %.
- [ ] **Pestaña 2:** `https://rumichaca-prevuelo.ericmaster.workers.dev/jurado` precargada.
- [ ] **Respaldo:** `/video` y capturas locales listas; cronómetro visible en `3:00`.
