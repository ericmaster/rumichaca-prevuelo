import type { DemoCase } from "../core/types";

export const DEMO_1: DemoCase = {
  id: "demo-1",
  name: "Caso A — Todo clasificado (listada + no listada)",
  description:
    "Resina PP (3902.10.00.00, 2,5%) + envases plásticos (3923.30.00.00, 5%). ISD esperado: USD 350; peor caso 5%: USD 500.",
  invoice: {
    invoiceNumber: "FAC-SIM-2026-001",
    date: "2026-11-27",
    currency: "USD",
    supplierName: "Insumos del Pacífico S.A.S.",
    supplierTaxId: "900000000-1",
    buyerName: "Plásticos Andinos Cía. Ltda.",
    buyerTaxId: "1790000000001",
    lines: [
      {
        description: "Resina de polipropileno virgen grado inyección (sacos 25 kg)",
        quantity: 4000,
        valueUsd: 6000,
        hsDeclared: "3902.10.00.00",
      },
      {
        description: "Envases plásticos PET con tapa rosca 500 ml",
        quantity: 20000,
        valueUsd: 4000,
        hsDeclared: "3923.30.00.00",
      },
    ],
    totalUsd: 10000,
  },
  text: [
    "FACTURA COMERCIAL SIMULADA Nro. FAC-SIM-2026-001",
    "Fecha: 2026-11-27 | Moneda: USD",
    "Proveedor: Insumos del Pacífico S.A.S. | NIT: 900000000-1 | Cali, Colombia",
    "Comprador: Plásticos Andinos Cía. Ltda. | RUC: 1790000000001 | Quito, Ecuador",
    "1. Resina de polipropileno virgen grado inyección (sacos 25 kg) | Cant: 4000 | HS: 3902.10.00.00 | Valor: USD 6000.00",
    "2. Envases plásticos PET con tapa rosca 500 ml | Cant: 20000 | HS: 3923.30.00.00 | Valor: USD 4000.00",
    "TOTAL FACTURA: USD 10000.00",
  ].join("\n"),
};

export const DEMO_2: DemoCase = {
  id: "demo-2",
  name: "Caso B — Mezcla con línea SIN FUENTE",
  description:
    "Resina PP (6000, 2,5%) + envases (3000, 5%) + Insumos varios (1000, sin subpartida). Total ISD null; conocido 300; máximo si sin resolver 350.",
  invoice: {
    invoiceNumber: "FAC-SIM-2026-002",
    date: "2026-11-27",
    currency: "USD",
    supplierName: "Insumos del Pacífico S.A.S.",
    supplierTaxId: "900000000-1",
    buyerName: "Plásticos Andinos Cía. Ltda.",
    buyerTaxId: "1790000000001",
    lines: [
      {
        description: "Resina de polipropileno virgen grado inyección (sacos 25 kg)",
        quantity: 4000,
        valueUsd: 6000,
        hsDeclared: "3902.10.00.00",
      },
      {
        description: "Envases plásticos PET con tapa rosca 500 ml",
        quantity: 15000,
        valueUsd: 3000,
        hsDeclared: "3923.30.00.00",
      },
      {
        description: "Insumos varios",
        quantity: 1,
        valueUsd: 1000,
      },
    ],
    totalUsd: 10000,
  },
  text: [
    "FACTURA COMERCIAL SIMULADA Nro. FAC-SIM-2026-002",
    "Fecha: 2026-11-27 | Moneda: USD",
    "Proveedor: Insumos del Pacífico S.A.S. | NIT: 900000000-1 | Cali, Colombia",
    "Comprador: Plásticos Andinos Cía. Ltda. | RUC: 1790000000001 | Quito, Ecuador",
    "1. Resina de polipropileno virgen grado inyección (sacos 25 kg) | Cant: 4000 | HS: 3902.10.00.00 | Valor: USD 6000.00",
    "2. Envases plásticos PET con tapa rosca 500 ml | Cant: 15000 | HS: 3923.30.00.00 | Valor: USD 3000.00",
    "3. Insumos varios | Cant: 1 | HS: N/D | Valor: USD 1000.00",
    "TOTAL FACTURA: USD 10000.00",
  ].join("\n"),
};

export const DEMO_3: DemoCase = {
  id: "demo-3",
  name: "Caso C (trampa) — Total inconsistente",
  description:
    "Total declarado USD 9.000 pero suma de líneas USD 10.000 -> bloqueado por TOTAL_MISMATCH.",
  invoice: {
    invoiceNumber: "FAC-SIM-2026-003",
    date: "2026-11-27",
    currency: "USD",
    supplierName: "Insumos del Pacífico S.A.S.",
    supplierTaxId: "900000000-1",
    buyerName: "Plásticos Andinos Cía. Ltda.",
    buyerTaxId: "1790000000001",
    lines: [
      {
        description: "Resina de polipropileno virgen grado inyección (sacos 25 kg)",
        quantity: 4000,
        valueUsd: 6000,
        hsDeclared: "3902.10.00.00",
      },
      {
        description: "Envases plásticos PET con tapa rosca 500 ml",
        quantity: 20000,
        valueUsd: 4000,
        hsDeclared: "3923.30.00.00",
      },
    ],
    totalUsd: 9000,
  },
  text: [
    "FACTURA COMERCIAL SIMULADA Nro. FAC-SIM-2026-003",
    "Fecha: 2026-11-27 | Moneda: USD",
    "Proveedor: Insumos del Pacífico S.A.S. | NIT: 900000000-1 | Cali, Colombia",
    "Comprador: Plásticos Andinos Cía. Ltda. | RUC: 1790000000001 | Quito, Ecuador",
    "1. Resina de polipropileno virgen grado inyección (sacos 25 kg) | Cant: 4000 | HS: 3902.10.00.00 | Valor: USD 6000.00",
    "2. Envases plásticos PET con tapa rosca 500 ml | Cant: 20000 | HS: 3923.30.00.00 | Valor: USD 4000.00",
    "TOTAL FACTURA: USD 9000.00",
  ].join("\n"),
};

export const DEMO_CASES: DemoCase[] = [DEMO_1, DEMO_2, DEMO_3];

export function getDemoCase(id: string): DemoCase | undefined {
  return DEMO_CASES.find((c) => c.id === id);
}
