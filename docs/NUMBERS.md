# NUMBERS (CP3 — fuente única de cifras)

Regla: cada cifra vive aquí una sola vez. README, deck, video, `/jurado` y entrega se verifican contra esta tabla con `grep`. Al freeze: regenerar con su comando y volver a verificar. Sin fuente o corrida → `NO MEDIDO`.

| Cifra | Valor | Fuente | Fecha | Comando que la regenera | Dónde aparece |
|---|---|---|---|---|---|
| ISD escenario base (USD 10.000) | `$350` (`6.000×2,5% + 4.000×5%`, sin exención) | `src/core/isd.ts` + `data/isd_annex.json` (Acuerdo MPCEI-2026-0043-A) y regla general SRI 5% | `2026-11-28` | `npm test` | `README, deck, COPY, VIDEO-SCRIPT, PROBLEM, PROPUESTA-VALOR` |
| ISD peor caso (5% plano en USD 10.000) | `$500` (diferencia vs. 5% plano: `$150`) | Regla general SRI 5% (`docs/PROBLEM.md`) | `2026-11-28` | `npm test` | `README, deck, COPY, VIDEO-SCRIPT, PROBLEM, PROPUESTA-VALOR` |
| Comisión wire Pichincha (hasta USD 10.000) | `$97,96` (personas, IVA incl.; corresponsal aparte `NO MEDIDO`) | Tarifario web Pichincha nov-2026 (`src/core/routes.ts`) | `2026-11` | `rg -n "97\.96\|97,96" src/ docs/` | `README, deck, COPY, VIDEO-SCRIPT, PROBLEM, PROPUESTA-VALOR` |
| Tramos wire Pichincha | `$56,97 / $76,31 / $97,96 / $115` (`≤1k / ≤5k / ≤10k / >10k`) | Tarifario web Pichincha nov-2026 (`docs/PROBLEM.md`, `src/core/routes.ts`) | `2026-11` | `rg -n "56\.97\|76\.31\|97\.96\|115" src/ docs/` | `PROBLEM` |
| Ratio ISD / comisión wire (escenario) | `3,6–5,1×` (`350/97,96 = 3,57`; `500/97,96 = 5,10`) | Cálculo propio (`docs/PROBLEM.md`) | `2026-11-28` | `node -e "console.log((350/97.96).toFixed(2),(500/97.96).toFixed(2))"` | `README, deck, PROBLEM, PROPUESTA-VALOR` |
| Subpartidas listado oficial ISD | `1.123` (`1.014` al `2,5%`, `109` al `0%`; resto `5%`) | `data/isd_annex.json` (Acuerdo MPCEI-2026-0043-A, RO 361) | `2026-09-03` | `node -e "const d=require('./data/isd_annex.json');console.log(d.rows.length,d.rows.filter(r=>r.isd===2.5).length,d.rows.filter(r=>r.isd===0).length)"` | `README, deck, COPY, VIDEO-SCRIPT, PROBLEM, PROPUESTA-VALOR` |
| Exención quincenal ISD | `$1.446/quincena` (`NO VERIFICADO` con contador; default OFF) | SRI (`srienlinea.ec/tramites-y-servicios/isd`) | `2026-11-28` | `rg -n "1\.446\|1446" README.md web/ COPY.md docs/` | `README, deck, COPY, VIDEO-SCRIPT, PROBLEM, PROPUESTA-VALOR` |
| Tarifa fintech (SIMULADA) | `USD 6 + 1,0%` (`$106,00` en USD 10.000; ilustrativa) | Fórmula ilustrativa en `src/core/routes.ts` | `2026-11-28` | `rg -n "USD 6 \+ 1" README.md docs/ src/` | `README, PROPUESTA-VALOR` |
| Importaciones EC desde CO (2025) | `7,3% · USD 1.949M` (3.er origen; `USD 1.846,7M` FOB COL→ECU) | Camecol/BCE y Analdex (2025) | `2026-02-26` | `rg -n "1\.949\|1\.846,7\|7,3%" README.md web/ docs/` | `README, deck, PROBLEM, PROPUESTA-VALOR` |
| Auditoría SRI sin ISD pagado (2022–2024) | `221` contribuyentes · `USD 363M` | SRI vía Vistazo (`2026-03-27`) | `2026-03-27` | `rg -n "221\|363M" README.md web/ docs/` | `README, deck, PROBLEM, PROPUESTA-VALOR` |
| Arena adversarial (`/jurado`, 20 casos) | `8/8 normales` · `0/12 trampas` aceptadas (`0` errores HTTP) | `docs/arena-results/arena-20261128-0219.json` | `2026-11-28` | `node scripts/arena-run.mjs` | `README, deck, COPY, VIDEO-SCRIPT, PROPUESTA-VALOR, /jurado` |
| Latencia arena (`/jurado`) | `p50 6.151 ms · p95 7.836 ms` | `docs/arena-results/arena-20261128-0219.json` | `2026-11-28` | `node scripts/arena-run.mjs` | `README, deck, VIDEO-SCRIPT` |
| Set ciego congelado (10 facturas) | `10/10 correctas` (normales `5/5`, sin HS `2/2`, trampas `3/3`; hash `290aa154b3ec6a16b56e919e0222273480e66c30304a10b98c76c5fac0773f99`) | `docs/blind-results/blind-20261128-0220.json` + `blind/ROOT.sha256` | `2026-11-28` | `node scripts/blind-run.mjs` | `README, deck, VIDEO-SCRIPT, PROPUESTA-VALOR, /jurado` |
| Latencia set ciego | `p50 6.621 ms · p95 10.212 ms` | `docs/blind-results/blind-20261128-0220.json` | `2026-11-28` | `node scripts/blind-run.mjs` | `README, deck, VIDEO-SCRIPT` |
| Latencia extracción PDF (`/api/extract`) | `5.898 ms` (`toMarkdown` + `mistral-small-3.1-24b-instruct`, n=1) | `docs/SPIKE-AI.md` | `2026-11-28` | `POST /api/extract` sobre `factura-resinas-andinas.pdf` | `SPIKE-AI` |
| Latencia extracción imagen JPG (`/api/extract`) | `5.489 ms` (visión `mistral-small-3.1-24b-instruct`, n=1) | `docs/SPIKE-AI.md` | `2026-11-28` | `POST /api/extract` sobre `factura-foto-envases.jpg` | `SPIKE-AI` |
| Tope de líneas por factura | `MAX_INVOICE_LINES = 12` | `src/core/validators.ts` | `2026-11-28` | `rg -n "MAX_INVOICE_LINES" src/` | `README, deck` |
| Caché precios Belo | `60 s` caché · `≤5 min` respaldo stale | `src/adapters/belo.ts` | `2026-11-28` | `rg -n "60\|stale" src/adapters/ COPY.md` | `README, deck, COPY, AGENTS` |
| Costo IA por consulta | `NO MEDIDO` | Sin medición en `/jurado` ni Workers AI | `2026-11-28` | `NO MEDIDO` | `README, deck, VIDEO-SCRIPT, PROPUESTA-VALOR, /jurado` |
| Tiempo SWIFT y cambio COP en receptor | `NO MEDIDO` | Sin dato público ni corrida real | `2026-11-28` | `NO MEDIDO` | `README, deck, PROBLEM, PROPUESTA-VALOR` |
| Latencia demo en vivo fuera de arena | `NO MEDIDO` | `web/public/deck/index.html` (`#s4`) | `2026-11-28` | `NO MEDIDO` | `deck` |
