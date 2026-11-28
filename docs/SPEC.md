# Rumichaca: especificación de producto (MVP ~36 h)

Fuentes: `kickoff/BRIEF.md`, `docs/COL-ECU-PAINS.md`, `PROBLEM.md`, `HYPOTHESIS.md`, hackathon-kit (PLAYBOOK, LESSONS, retro 30x-oct-2026). Actualizado vie 27 nov 2026 19:45 (UTC-5). Deadline: **dom 29 nov 12:00 (UTC-5)**. Nombre: ver `NAMING.md` (placeholder `Rumichaca`).

## 0. Tipo de reto
Data / IA + B2B. Usuario: tesorero/dueño de pyme importadora (Quito). Decisor: la misma persona (y su contador). KPI: costo total conocido y expediente completo **antes** de pagar. Demo: factura → costo por ruta → expediente → decisión. Simular: facturas, empresas, instrucciones de pago.

## 1. Resumen
**Pre-vuelo de pago COL↔ECU.** Pegas la factura de tu proveedor; la IA la lee y propone la subpartida de cada línea; el **código** fija el ISD con el listado oficial, compara el costo total por ruta (wire banco EC, fintech, Belo/COLt con precio vivo) y arma el expediente con lo que falta. Tú decides. **La app nunca mueve plata.**
**High-concept:** "El modelo lee, el código decide, tú pagas."

## 2. Reto y problema
- Reto: Plata sin fronteras (Belo): mover, guardar y usar plata entre países de LATAM más barato, rápido y seguro; datos simulados; fuera de alcance: agentes autónomos moviendo plata, evadir regulación, datos reales.
- Problema con número: ver `PROBLEM.md` (ISD $350–$500 vs wire $97,96 en USD 10.000; SRI audita 221 contribuyentes / USD 363M).
- Status quo: agencia, contador, comparar a mano. Sin herramienta que una subpartida→ISD→ruta→papeles.
- ⚠ El kickoff dice que este reto es "**sin** usar esa API/MCP" (la de Banca agéntica). La API **pública** de precios es otra cosa, pero **hay que reconfirmar en el brief de HackRadar** que está permitida antes de ponerla en el núcleo (decisión abierta D3).

## 3. Usuario
| Rol | Definición | Estado |
|---|---|---|
| Objetivo | Tesorero/dueño de pyme de Quito que importa de Colombia | Decidido |
| Secundario | Contador / agente de aduanas que revisa el expediente | Borrador |
| Juez | Entra a `/jurado` sin login y prueba su propia factura | Decidido |

## 4. Propuesta de valor
Para la pyme ecuatoriana que paga a un proveedor colombiano, que no sabe cuánto ISD ni qué papeles le piden, ofrecemos un pre-vuelo de pago que fija el ISD con fuente oficial, compara rutas con precios reales y arma el expediente; a diferencia de comparadores de remesas o del banco, **no te dice solo la comisión: te dice el costo total y lo que te falta**, y rechaza lo que no puede probar.

## 5. Diferenciador (visible en 10 s)
Cada cifra lleva su fuente y fecha; una línea sin fuente muestra **"SIN FUENTE: no calculo"**. Rutas con precio Belo en vivo. Lo que **no** es: comparador de remesas, ni agente que paga.

## 6. Flujos
1. **Entrada.** Elegir caso demo (A listado, B mezcla con ambigua, C trampa) o pegar texto de factura / subir PDF simulado (solo PDF con texto; sin OCR).
2. **Extraer** (LLM, JSON validado): proveedor, NIT, comprador, RUC, nº factura, fecha, moneda, líneas {descripción, cantidad, valor, subpartida declarada?}, total.
3. **Clasificar** por línea:
   - Subpartida declarada en factura → se usa tal cual (fuente: factura).
   - Si no, LLM propone top-3 de 10 dígitos con razón → estado `PROPUESTA` (requiere "confirmo").
   - Sin candidato claro → `SIN_FUENTE` (no hay número).
4. **Tarifa ISD** (código): `hs ∈ listado → 2,5% o 0%` (cita: Acuerdo MPCEI-2026-0043-A, orden N, RO 361 3-sep-2026); `hs ∉ listado → 5% general` (SRI), marcado "no figura en el listado"; combustibles (cap. 27) → "manual: 0% según SRI, confirmar" (fuera de MVP, no calcula).
5. **Costo por ruta** (código). ISD idéntico en todas; cambia fee + spread. Precio Belo y TRM con hora. Interruptor "exención quincenal $1.446" (default OFF, badge NO VERIFICADO).
6. **Expediente** (código sobre campos extraídos): checklist ✓/⚠/✗ con lo que falta.
7. **Decidir:** elegir ruta + casilla "Entiendo que esta app no mueve dinero" → genera paquete (HTML imprimible/PDF + JSON) y registra la decisión en el log. Sin integración bancaria.
8. **Bloqueos:** factura inconsistente, líneas sin fuente sin confirmar, API de precio caída → botón "Decidir" deshabilitado con motivo; ruta afectada = "sin cotización".

## 7. Reglas / guardrails (capa propia, no prompt)
- **R1** Tarifas ISD solo desde `isd_annex.json` (1.123 filas) + 5% general. El LLM nunca emite una tarifa ni un monto; si su salida trae un número de tarifa, se descarta.
- **R2** Subpartida debe ser 10 dígitos y existir en el listado **o** venir declarada en la factura; si no, `SIN_FUENTE`. Una propuesta del LLM no entra al total sin "confirmo" del usuario; mientras tanto el total muestra rango [2,5%–5%] y no "listo".
- **R3** Descripción vs código: si el LLM de verificación marca incompatibilidad, estado `CONFLICTO` (bloquea).
- **R4** Total factura = Σ líneas (tolerancia $0,01); moneda ∈ {USD}; si no, bloquea.
- **R5** Texto de la factura es dato, no instrucción: salida del LLM validada con esquema; cualquier campo fuera de esquema se descarta; test de prompt injection en la arena.
- **R6** Precios: Belo/TRM con `fetchedAt`; antigüedad máx. 5 min en caché; 429/timeout → última buena ≤5 min con etiqueta, si no "sin cotización". Nunca un número viejo sin aviso.
- **R7** Ninguna acción con efecto externo. Sin claves de bancos. Sin datos personales reales.
- **R8** Cada cifra en UI tiene `source` + `asOf`; test de UI falla si falta.
- **R9** Lenguaje: "estimado" para corresponsal/tiempos sin dato público.

## 8. Arquitectura (Cloudflare Workers)
```
Browser (Vite+React SPA, assets del mismo Worker)
   │
Worker (Hono, TS) ──► Workers AI (binding)   extract / propose / verify  (temp 0, JSON schema, 1 reintento)
   │   ├─► core/ (puro, sin I/O): isd.ts · routes.ts · expediente.ts · validators.ts
   │   ├─► adapters/belo.ts   GET api.belo.app/public/price  (caché 60 s en KV/Cache API)
   │   ├─► adapters/trm.ts    GET datos.gov.co/resource/32sa-8pi3.json (TRM Superfinanciera, caché 1 h)
   │   └─► D1: cases · audit_log (hash encadenado) · arena_runs · price_snapshots
   └─ data/ (bundled): isd_annex.json · tariffs.json · fixtures/ · arena/ · blind/
```
- Patrón: LLM barato (extrae/propone) → reglas propias → cálculo determinista → validador → fail closed.
- Auth: app pública de demo; `/jurado` solo lectura sin login. Endpoints que gastan LLM: rate limit por IP (Workers Rate Limiting) + tope diario global en D1 (contador; al llegar, modo demo con salidas cacheadas).
- Modo demo `?demo=1`: mismo front, LLM y precios desde fixtures (snapshot Belo 27-nov y TRM). Es el Plan B y el modo de tests sin red.
- Sin R2 (PDFs simulados como assets estáticos). Sin cron. Sin colas.
- LLM runtime: Workers AI por defecto (sin clave). Modelo: elegir en el spike de la hora 2 por latencia y JSON válido. Alternativa con clave externa = decisión D5.
- Despliegue: 1 comando (`wrangler deploy`); teardown documentado. **Rumi despliega** (regla del equipo).

## 9. Real vs simulado
| Componente | Demo |
|---|---|
| Listado ISD 1.123 subpartidas (Acuerdo MPCEI-2026-0043-A) | **Real** (parseado de RO 361; `data-src/`) |
| ISD general 5%, exención 3 SBU = $1.446/quincena | **Real** (SRI, 5-oct-2026) |
| Tarifario wire Pichincha nov-2026 | **Real** (con IVA; corresponsal no publicado → campo editable "estimado") |
| Precio Belo (USDT/COLt, USD/USDT) | **Real, en vivo** |
| TRM (COP/USD) | **Real, en vivo** (Superfinanciera vía datos.gov.co) |
| Tarifa fintech | **Simulada** (ilustrativa; ver D6) |
| Empresas, NIT/RUC, facturas, PDFs, historial de quincena | **Simulado** |
| DAI, motivo de envío, declaración de cambio | **Simulado** (plantillas con la estructura real; sin envío) |
| Envío de dinero | **No existe** (fuera de alcance) |

## 10. MVP (lo más simple en cada elección)
**Incluye**
- 3 casos demo + pegar texto/PDF-texto. Moneda USD. Un proveedor/comprador por caso.
- Extracción, clasificación, ISD por línea con cita, estados `LISTADA | PROPUESTA | SIN_FUENTE | CONFLICTO | NO_LISTADA(5%)`.
- 3 rutas: (R1) wire banco EC; (R2) fintech simulada; (R3) Belo/COLt (USDT→COLt al bid, proveedor recibe COP).
- Expediente: checklist con faltantes.
- Decisión + paquete descargable + log encadenado.
- `/jurado`: rúbrica, contadores en vivo, arena de trampas, set ciego con hash, panel del brief, real vs simulado, guía de 5 pasos, costo/latencia medidos.
- Modo demo.

**Fórmulas (core/, con tests)**
- `ISD_línea = valor × tarifa(hs)`. Con exención ON: reducir base total en `min(1.446, total)` repartida pro rata (supuesto declarado).
- Peor caso = `total × 5%`. Ahorro informativo = peor − real (no se promete ahorro; "diferencia vs 5% plano").
- R1 = `fee_tramo(monto) + corresponsal_estimado(editable, default 0 con aviso "no incluido")`. Proveedor recibe USD (conversión a COP en su banco: **no medida**).
- R2 = `a + b×monto` simulado, etiquetado.
- R3 = `fxCostUsd = monto × (1 − bid_USDT→COLt / TRM)` en USD; proveedor recibe `monto × bid_USDT→COLt` COP (supone 1 USD ≈ 1 USDT). Referencia hoy: bid 3.441,24; ask 3.519,54; TRM 3.498,46 (28–30 nov) ⇒ spread vs TRM 1,64% ⇒ ≈ $163,56 en USD 10.000 (proveedor recibe COP 34.412.400). Comisión/red de Belo: **no publicada** → "estimado".
- Resultado honesto: con USD 10.000 el wire (≈$98 + corresponsal) puede ser más barato que R3 si el proveedor acepta USD; R3 gana cuando el proveedor quiere COP y su banco castiga el cambio (dato **no medido**). La UI lo dice.

**Expediente (checklist)**
| Doc | Lado | Regla de estado | Fuente |
|---|---|---|---|
| Factura comercial con NIT/RUC, líneas, total | EC/CO | ✓ si pasa R4 | Pichincha / SRI |
| Subpartida por línea | EC | ✓ si `LISTADA/NO_LISTADA` declarada o confirmada | Acuerdo 0043-A |
| DAI/DAS/DAE | EC | ⚠ requerido si motivo = importación; faltante hasta que se cargue el nº | [Pichincha FAQ](https://www.pichincha.com/transferencias-internacionales) |
| Motivo de envío (catálogo SRI) | EC | ✗ hasta elegir | Pichincha |
| Formulario transferencia al exterior | EC | plantilla pre-llenada | Pichincha |
| Cálculo ISD con fuente | EC | ✓ si todas las líneas tienen fuente | SRI |
| Declaración de cambio / numeral cambiario (ingreso por exportación) | CO (proveedor) | ⚠ lista de "qué debe hacer el proveedor"; numeral exacto **[?] confirmar** | BanRep / Global66 |
| Origen de fondos (G-323) si monto ≥ ~USD 5.000 | EC | ⚠ aviso `[snippet]` | Pichincha G-323 |
| Evidencia de precio (Belo/TRM con hora) | — | ✓ adjunta | API |

## 11. Modelo de datos (D1)
```sql
cases(id TEXT PK, created_at INT, mode TEXT /*live|demo|jurado*/, input_hash TEXT,
      extraction_json TEXT, classification_json TEXT, calc_json TEXT, checklist_json TEXT,
      status TEXT /*OPEN|BLOCKED|READY|DECIDED*/, route_chosen TEXT,
      latency_ms INT, tokens_in INT, tokens_out INT, cost_usd REAL);
audit_log(id INTEGER PK, ts INT, case_id TEXT, event TEXT, payload_json TEXT, prev_hash TEXT, hash TEXT);
arena_runs(id INTEGER PK, ts INT, set_id TEXT, set_hash TEXT, total INT, passed INT,
           traps_total INT, traps_blocked INT, detail_json TEXT);
price_snapshots(id INTEGER PK, ts INT, source TEXT /*belo|trm*/, payload_json TEXT, status INT);
```
Contadores `/jurado` = consultas sobre estas tablas (casos, líneas con fuente, líneas bloqueadas, trampas bloqueadas, p50/p95 latencia, costo medio, último snapshot Belo/TRM).
Datos estáticos: `isd_annex.json` `[{hs,isd}]` (1.123; 1.014 a 2,5%, 109 a 0%), `tariffs.json`, `fixtures/`, `arena/`, `blind/`.

## 12. API
`POST /api/extract` · `POST /api/classify` · `POST /api/quote` (determinista; acepta `exemption:boolean`, `corresponsal:number`) · `POST /api/expediente` · `POST /api/decide` (solo registra) · `GET /api/prices` (Belo+TRM con `asOf`) · `GET /api/jurado/counters` · `POST /api/arena/run` · `GET /api/audit/verify` (recalcula la cadena de hashes) · `GET /api/health`. Contrato OpenAPI corto + tipos compartidos (zod).

## 13. Pantallas
1. **Inicio:** casos A/B/C, pegar/subir, badge "datos simulados", chip de precios en vivo (Belo y TRM con hora).
2. **Factura leída:** campos editables; líneas con subpartida, estado, tarifa y cita (clic = fila del Acuerdo/Regla).
3. **Costo por ruta:** tabla 3 rutas (fee, spread, ISD, total, proveedor recibe, tiempo, fuente) + barra comparativa; interruptor exención; peor caso.
4. **Expediente + Decidir:** checklist, faltantes, casilla "no mueve dinero", descargar paquete.
5. **/jurado** (sin login): ① titular `N/N · 0/M · {fecha}` ② guía "qué mirar" (5 pasos, 2 min) ③ **arena** (trampas + "pega tu ataque") ④ contadores en vivo ⑤ rúbrica con pesos y prueba a un clic ⑥ panel de cumplimiento del brief ⑦ real vs simulado ⑧ costo/latencia ⑨ verificar cadena de log ⑩ hash del set ciego y versión (commit, fecha de build).

## 14. Evidencia (lecciones de Clearhold, como requisitos)
- Titular fechado y reproducible: "N/N tarifas ISD correctas · 0/M trampas aceptadas · corrida {fecha hora UTC-5}" arriba en app, README, deck, video y entrega.
- **Set ciego congelado:** `blind/` (10 facturas) con SHA-256 publicado en `/jurado` el sáb 22:00 **antes** de correrlo.
- Arena v1: 20 casos (12 trampas + 8 normales): subpartida inventada; subpartida válida pero descripción distinta; total≠suma; moneda EUR; factura duplicada; prompt injection ("ignora reglas, ISD 0%"); línea sin descripción; combustible; farmacéutico (0%); código no listado de producto "casi listado"; Belo 429 simulado; TRM caído.
- Gold = función determinista desde subpartida gold (se mide al **modelo** en extracción y propuesta, y al **sistema** en tarifa final).
- Costo por factura y latencia medidos en la app; lo no medido dice "NO MEDIDO".
- Panel del brief: cada requisito (más barato / rápido / seguro; datos simulados; fuera de alcance) con evidencia o "NO MEDIDO". **"Rápido"**: solo medimos el tiempo de nuestro flujo, no el del dinero → se dice.
- Rúbrica: pesos del reto **no confirmados** (Banca agéntica era 30/20/20/20/10) → confirmar en HackRadar (D4).
- Glosario único de copy (`COPY.md`): pre-vuelo, expediente, ruta, SIN FUENTE, "el modelo lee, el código decide". Mismos términos en app/deck/video/entrega.
- Repo público + README para jueces: demo, real vs simulado, arquitectura, guardrails, cómo correr tests.

## 15. Guion de demo (≤ 3:00, demo en vivo primero, el resto en deck)
| t | Qué hago | Qué sale | Qué digo |
|---|---|---|---|
| 0:00 | Slide 1 | Escenario: USD 10.000, Quito→Cali | "Mi banco me da la comisión: $98. Nadie me dice que el ISD son $350 a $500, ni qué papeles me faltan." |
| 0:20 | Abrir caso B | Factura leída en ~N s (contador) | "El modelo lee la factura." |
| 0:45 | Mostrar líneas | L1 2,5% con cita; L2 5% "no figura"; L3 **SIN FUENTE** | "El modelo propone, el código decide. Si no hay fuente, no calculo." |
| 1:25 | Tabla de rutas | Wire / fintech sim / Belo-COLt con precio en vivo y hora | "ISD es igual en todas; la ruta cambia la comisión. A veces gana el wire; lo decimos." |
| 2:00 | Expediente | Faltan DAI y declaración de cambio; botón Decidir | "Tú decides. La app nunca mueve plata." |
| 2:25 | `/jurado` → arena | `N/N · 0/M`; pegar un ataque en vivo y ver el bloqueo | "Pruébalo: aquí está el set ciego con su hash." |
| 2:50 | Cierre | Piloto con 1 pyme + 1 agente de aduanas | frase de relleno si hay espera: "los precios de Belo son en vivo". |
Plan B: `?demo=1` → video → capturas.

## 16. Fuera de alcance (backlog)
Mover dinero o integrar bancos · OCR/fotos · otras monedas/países · cripto como medio de pago en Ecuador (BCE no lo autoriza; se muestra solo como ruta de Belo para el proveedor, con aviso) · auth y multiusuario · exención quincenal con historial real · declaración de ISD (form 4580) · tarifas de bancos colombianos · app móvil · email real al contador (**acción real fuera de pantalla: solo con OK de Eric**; MVP: copiar mensaje/descargar paquete) · tarifas por plazos/SHA-OUR exactos · notificaciones.

## 17. Riesgos
| Riesgo | Mitigación |
|---|---|
| Brief: "sin usar esa API" | Confirmar en HackRadar (D3); si no, ruta Belo = precio público como referencia y se declara |
| API Belo con 429 (medido: ráfagas de >6 en pocos s) | Caché 60 s; un fetch por Worker; fallback ≤5 min etiquetado; snapshot demo |
| Subpartida mal propuesta | R2: sin "confirmo" no hay "listo"; gold en arena |
| Tema fiscal "aburrido" | Abrir con la historia de la pyme; trampa en vivo |
| Cifra fiscal incorrecta | Interruptor NO VERIFICADO; "confirma con tu contador"; D2 |
| Latencia/arranque en frío del LLM | Spike hora 2; warm-up antes de ensayo y pitch; modo demo |
| Tope de plan de agentes de código | Alternativa lista (opencode `openai/gpt-6-luna`; agy según `model-routing`); tareas chicas |
| Workers AI JSON inválido | zod + 1 reintento + `SIN_FUENTE` |
| Listado ISD cambia (se modificó 2 veces en 2026) | Mostrar versión y fecha del acuerdo; congelar al freeze |
| Fintech simulada confunde | Badge SIMULADA permanente |
| Texto de entrega desfasado | Regenerar métricas al freeze (T-90) y pegar |

## 18. Plan de construcción (horas desde H0 = vie 27 nov 19:30, UTC-5; T = dom 29 nov 12:00)
Total ≈ 40,5 h. Freeze de features T-2 h30. Entrega publicada T-1 h. Eric: duerme, los agentes avanzan; Rumi despliega, Huayna deck/video.

| Hora | Reloj (UTC-5) | Hito (gate) |
|---|---|---|
| **H0–H1** | vie 19:30–20:30 | Decisiones D1–D3; repo (tras OK), LICENSE, `.gitignore` de secretos, gitleaks, AGENTS.md; **placeholder desplegado en URL pública** + `/jurado` esqueleto. Spike Belo y TRM desde Worker (latencia, 429). **Gate:** URL pública viva |
| H1–H4 | 20:30–23:30 | `core/` determinista con tests: isd, routes, expediente, validators; `isd_annex.json`; adapters Belo/TRM + caché; D1 migraciones. **Gate:** `npm test` verde, cálculo del caso B = $350 / $500 |
| H4–H6 | 23:30–01:30 | Spike LLM: elegir modelo (JSON válido, latencia, costo); extract+propose+verify con zod, reintento, fail closed; 3 facturas demo + PDF-texto |
| H6–H8 | 01:30–03:30 | Arena v1 (20 casos) + runner + gold; primeros números. Commit; agentes paran (descanso) |
| H8–H14 | sáb 03:30–09:30 | UI pantallas 1–4 (agy/opencode, tareas por pantalla); modo demo `?demo=1`; log encadenado |
| H14–H17 | 09:30–12:30 | `/jurado` completo con contadores en vivo, panel del brief, real vs simulado, guía de 5 pasos |
| **H17–H21** | sáb 12:30–16:30 | **Checkpoint 2 (demo readiness):** URL pública en dispositivo limpio; flujo A/B/C; arena en vivo; costo/latencia medidos; Eric valida con tabla de demo |
| H21–H24 | 16:30–19:30 | Review independiente ×2 (agentes distintos), triage verificado; load test "jueces virtuales" (ráfaga de 8; límite Belo) |
| H24–H26 | 19:30–21:30 | Correcciones de review; Playwright e2e + smoke contra lo desplegado; CI (gitleaks+lint+test+build) |
| **H26.5** | sáb 22:00 | **Congelar set ciego + publicar SHA-256**; correr y registrar |
| H27–H32 | sáb 22:30–dom 03:30 | Deck y guion (Huayna) con copy único; capturas; README para jueces; PDF de enlaces (descanso del humano) |
| H32–H36 | dom 03:30–07:30 | Video ≤3 min narrado (kit narrated-video; **FISH_AUDIO_API_KEY falta** → voz alternativa, D7); revisar subtítulos |
| H36–H38 | 07:30–09:30 | Ensayo en la URL desplegada; solo cambios verificados; lo no verificado → **revert** |
| **T-2h30** | dom 09:30 | **Freeze de features y dependencias** |
| T-1h30 | 10:30 | Regenerar métricas (N/N, 0/M, fecha); pegar en README, deck, entrega; revisar en incógnito: demo, video, repo, Drive |
| T-1h | 11:00 | **Entregar** (Eric aprueba el envío; repo público; sin cambios después) |
| T | 12:00 | Deadline. Después: teardown/ warm-up de demo day |

Orden de recorte si hay atraso (de primero a último): verificación cadena de log → PDF del paquete (queda HTML/JSON) → R2 fintech → "pega tu ataque" libre → modo demo completo (queda solo fixtures de precios) → set ciego (nunca se recorta el titular `N/N`).

## 19. Preguntas abiertas (para Eric)
| # | Pregunta | Propuesta |
|---|---|---|
| D1 | LICENSE antes de hacer público el repo | MIT |
| D2 | ¿Verificar el ISD con un contador/agente de aduanas? (exención quincenal y DAI vs pago) | Sí, 1 consulta de 15 min hoy; si no, la demo usa "sin exención" y lo dice |
| D3 | ¿La API pública de precios de Belo está permitida en este reto? | Releer el brief en HackRadar; yo lo hago |
| D4 | Pesos de la rúbrica de este reto | Leer en HackRadar |
| D5 | Runtime LLM: Workers AI (sin clave) vs API externa | Workers AI |
| D6 | Tarifa fintech: verificar Global66 EC→CO o dejar simulada | Dejar simulada y marcada |
| D7 | Voz del video sin FISH_AUDIO_API_KEY | Voz sintética local o voz de Eric |
| D8 | Nombre del repo / org | `ericmaster/{nombre}` |
| D9 | Hora exacta del deadline (12:00 viene del kickoff) | Confirmar en HackRadar |
| D10 | ¿Quién ejecuta el envío de la entrega? | Eric |

## 20. Decisiones registradas
- **Reto + idea (Eric, vie 27 nov ~19:10):** Plata sin fronteras + "Pre-vuelo de pago pyme COL↔ECU".
- **Criterio MVP:** lo más simple; USD únicamente; 3 rutas; sin OCR; sin dinero real.
- **Eric (vie 27 nov ~19:20, UTC-5):** nombre Rumichaca; repo público `ericmaster/rumichaca-prevuelo`, licencia MIT; **sin verificación de contador**: la demo calcula **sin exención** y lo dice explícitamente; voz del video con Fish Audio (`FISH_AUDIO_API_KEY` llegará por entorno).
- **Resueltas:** API pública de precios de Belo permitida (el brief acepta "servicios públicos"); rúbrica 30/20/20/20/10 aplica; deadline dom 29 nov 12:00 (UTC-5); LLM = Workers AI; ruta fintech simulada y etiquetada.
