# Rumichaca — pre-vuelo de pago COL↔ECU

> El modelo lee, el código decide, tú pagas.

Proyecto del 30X Hackathon (27–29 nov 2026), reto **Plata sin fronteras** (Belo). Estado: **en construcción** (H0).

Pegas la factura de tu proveedor colombiano; la IA propone la subpartida de cada línea; el código fija el ISD con el listado oficial (Acuerdo MPCEI-2026-0043-A), compara el costo total por ruta (wire banco EC, fintech simulada, Belo/COLt con precio vivo) y arma el expediente con lo que falta. **La app nunca mueve dinero.**

- Datos de empresas y facturas: **simulados**. Precios Belo y TRM: **reales**.
- Exención quincenal de ISD ($1.446): **no verificada**; la demo calcula **sin exención**.
- Docs: [`docs/PROBLEM.md`](docs/PROBLEM.md) · [`docs/HYPOTHESIS.md`](docs/HYPOTHESIS.md) · [`docs/SPEC.md`](docs/SPEC.md)

## Correr
```bash
npm install && npm test && npm run dev
```

Licencia: MIT.
