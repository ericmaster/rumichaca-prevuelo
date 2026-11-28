# AGENTS.md — Rumichaca

Qué: pre-vuelo de pago Ecuador → Colombia. Pega factura → IA lee y propone subpartida → CÓDIGO fija ISD (listado oficial) → compara rutas → expediente. Persona decide. App NUNCA mueve plata.
Reto: 30X Hackathon, Plata sin fronteras (Belo). Deadline dom 29 nov 2026 12:00 (UTC-5). Rúbrica 30/20/20/20/10 (impacto/innovación/viab. técnica/viab. implementación/presentación).
Spec: docs/SPEC.md. Problema: docs/PROBLEM.md. Hipótesis: docs/HYPOTHESIS.md. Cifras: docs/NUMBERS.md (fuente única).
Proceso: hackathon-kit (/workspace/hackathon-kit/PLAYBOOK.md §Kickoff y §Gates CP0–CP5). Antes de pasar de fase: `node /workspace/hackathon-kit/scripts/gate-check.mjs . --gate N`. Aprobaciones solo de Eric.

## Reglas (no negociables)
- LLM lee y propone. Código decide. LLM nunca emite tarifa ni monto.
- Sin fuente → "SIN FUENTE: no calculo". Falla cerrado.
- Cada cifra: source + asOf.
- Cero secretos en git. `.env*` ignorado. Secretos con `wrangler secret`.
- Solo datos simulados (empresas/facturas). Precios Belo/TRM reales.
- Exención quincenal $1.446: default OFF, badge "NO VERIFICADO". Demo dice "sin exención".
- No mover dinero. No bancos reales. No evadir ISD.
- Copy único: pre-vuelo, expediente, ruta, SIN FUENTE, "el modelo lee, el código decide".
- Tarea chica por commit. Tests antes de deploy.

## Stack
Cloudflare Workers + Hono + TS. zod. vitest. D1 (luego). Workers AI (binding AI).
Cuenta CF: "Main" (CLOUDFLARE_ACCOUNT_ID por entorno, no en git).

## Comandos
- `npm test` · `npm run typecheck` · `npm run deploy` · `npm run dev`
- Deploy: `CLOUDFLARE_ACCOUNT_ID=... npx wrangler deploy`

## Tooling instalado (box, 27-nov-2026)
node v24.22.1 · npm · wrangler 4.169.0 · hono 4 · zod 3 · vitest 2 · gh (ericmaster) · agy 1.5.18 · opencode 2.3.2 (modelo `openai/gpt-6-luna` únicamente; nunca gpt-6.2-sol / gpt-6.1-sol) · agy Swarm PROHIBIDO.

## Datos
- `data/isd_annex.json`: 1.123 subpartidas, Acuerdo MPCEI-2026-0043-A (RO 361, 3-sep-2026). 2,5% (1.014) / 0% (109). No listada → 5% general.
- Precios: Belo `https://api.belo.app/public/price` (429 en ráfagas; caché 60 s; stale ≤5 min etiquetado). TRM: datos.gov.co `32sa-8pi3`.

## Estructura
src/core/ (puro, sin I/O) · src/adapters/ · src/index.ts · data/ · test/ · docs/
