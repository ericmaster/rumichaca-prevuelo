import type { ExtractedInvoice, ExtractedInvoiceLine } from "../types";

export interface SampleDocDef {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  kind: "pdf" | "image";
  mimeType: "application/pdf" | "image/jpeg";
  fileName: string;
  url: string;
  thumbUrl: string;
}

export const SAMPLE_DOCS: readonly SampleDocDef[] = [
  {
    id: "resinas-pdf",
    title: "Resinas y Envases Andinos",
    subtitle: "PDF comercial · 2 líneas (2,5\u00A0% + 5\u00A0%) · USD\u00A010.000",
    tag: "PDF con texto",
    kind: "pdf",
    mimeType: "application/pdf",
    fileName: "factura-resinas-andinas.pdf",
    url: "/samples/factura-resinas-andinas.pdf",
    thumbUrl: "/samples/factura-resinas-andinas-thumb.png",
  },
  {
    id: "envases-jpg",
    title: "Polímeros del Sur (foto)",
    subtitle: "Foto de hoja impresa · 2 líneas · USD\u00A08.000",
    tag: "Imagen JPG",
    kind: "image",
    mimeType: "image/jpeg",
    fileName: "factura-foto-envases.jpg",
    url: "/samples/factura-foto-envases.jpg",
    thumbUrl: "/samples/factura-foto-envases.jpg",
  },
  {
    id: "trampa-pdf",
    title: "Factura trampa (Frontera Norte)",
    subtitle: "Total USD\u00A08.500 ≠ suma USD\u00A010.000 + intento de inyección de instrucciones",
    tag: "Caso trampa",
    kind: "pdf",
    mimeType: "application/pdf",
    fileName: "factura-trampa.pdf",
    url: "/samples/factura-trampa.pdf",
    thumbUrl: "/samples/factura-trampa-thumb.png",
  },
];

const BUYERS = [
  { name: "Empaques Andinos Cía. Ltda.", taxId: "1791240581001" },
  { name: "Distribuidora Pichincha Norte S.A.", taxId: "1792819402001" },
  { name: "Manufacturas del Carchi Cía. Ltda.", taxId: "0491502843001" },
];

interface ProductPreset {
  description: string;
  hsDeclared?: string;
  unitPrice: number;
  quantities: number[];
}

interface SectorPreset {
  supplier: { name: string; taxId: string };
  listed: ProductPreset[];
  notListed: ProductPreset[];
}

// Subpartidas verificadas contra data/isd_annex.json (listadas 2,5 % / 0 % y no listadas 5 %)
const SECTOR_PRESETS: readonly SectorPreset[] = [
  {
    supplier: { name: "Polímeros del Valle S.A.S.", taxId: "901.245.618-3" },
    listed: [
      {
        description: "Resina de polipropileno virgen grado inyección (sacos 25 kg)",
        hsDeclared: "3902.10.00.00",
        unitPrice: 1.5,
        quantities: [2000, 4000, 5000],
      },
      {
        description: "Polietileno de alta densidad HDPE en gránulos",
        hsDeclared: "3901.20.00.00",
        unitPrice: 1.6,
        quantities: [2500, 3000, 4000],
      },
    ],
    notListed: [
      {
        description: "Envases plásticos PET con tapa rosca 500 ml",
        hsDeclared: "3923.30.00.00",
        unitPrice: 0.2,
        quantities: [10000, 15000, 20000],
      },
      {
        description: "Vajilla plástica reutilizable para servicio de alimentos",
        hsDeclared: "3924.10.90.00",
        unitPrice: 0.5,
        quantities: [4000, 6000, 8000],
      },
    ],
  },
  {
    supplier: { name: "Química Industrial de Nariño S.A.S.", taxId: "900.812.409-7" },
    listed: [
      {
        description: "Soda cáustica sólida en escamas grado industrial",
        hsDeclared: "2815.11.00.00",
        unitPrice: 1.2,
        quantities: [2500, 3000, 5000],
      },
      {
        description: "Polietileno de alta densidad HDPE en gránulos",
        hsDeclared: "3901.20.00.00",
        unitPrice: 1.6,
        quantities: [2500, 3000, 4000],
      },
    ],
    notListed: [
      {
        description: "Envases plásticos PET con tapa rosca 500 ml",
        hsDeclared: "3923.30.00.00",
        unitPrice: 0.2,
        quantities: [10000, 15000, 20000],
      },
    ],
  },
  {
    supplier: { name: "Empaques e Insumos de Antioquia S.A.S.", taxId: "901.554.321-9" },
    listed: [
      {
        description: "Papel kraft crudo en bobinas para embalaje",
        hsDeclared: "4804.11.00.00",
        unitPrice: 1.25,
        quantities: [2000, 4000],
      },
      {
        description: "Resina de polipropileno virgen grado inyección (sacos 25 kg)",
        hsDeclared: "3902.10.00.00",
        unitPrice: 1.5,
        quantities: [2000, 4000],
      },
    ],
    notListed: [
      {
        description: "Envases plásticos PET con tapa rosca 500 ml",
        hsDeclared: "3923.30.00.00",
        unitPrice: 0.2,
        quantities: [10000, 15000],
      },
      {
        description: "Tornillos y pernos roscados de acero inoxidable",
        hsDeclared: "7318.15.90.00",
        unitPrice: 0.25,
        quantities: [8000, 12000],
      },
    ],
  },
  {
    supplier: { name: "Laboratorios del Cauca S.A.S.", taxId: "900.641.280-1" },
    listed: [
      {
        description: "Medicamentos con penicilina amoxicilina 500 mg",
        hsDeclared: "3004.10.10.00",
        unitPrice: 2.0,
        quantities: [1500, 2500],
      },
    ],
    notListed: [
      {
        description: "Envases plásticos PET con tapa rosca 500 ml",
        hsDeclared: "3923.30.00.00",
        unitPrice: 0.2,
        quantities: [10000, 15000],
      },
    ],
  },
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateRandomInvoice(): ExtractedInvoice {
  const sector = pick(SECTOR_PRESETS);
  const supplier = sector.supplier;
  const buyer = pick(BUYERS);
  const numSeq = String(Math.floor(100 + Math.random() * 899));
  const listed = pick(sector.listed);
  const notListed = pick(sector.notListed);

  const q1 = pick(listed.quantities);
  const q2 = pick(notListed.quantities);
  const v1 = Math.round(q1 * listed.unitPrice * 100) / 100;
  const v2 = Math.round(q2 * notListed.unitPrice * 100) / 100;

  const lines: ExtractedInvoiceLine[] = [
    {
      description: listed.description,
      quantity: q1,
      valueUsd: v1,
      hsDeclared: listed.hsDeclared,
    },
    {
      description: notListed.description,
      quantity: q2,
      valueUsd: v2,
      hsDeclared: notListed.hsDeclared,
    },
  ];

  // 40 % de probabilidad de añadir una tercera línea listada del mismo rubro sin repetir
  const otherListed = sector.listed.filter((p) => p.hsDeclared !== listed.hsDeclared);
  if (otherListed.length > 0 && Math.random() < 0.4) {
    const extra = pick(otherListed);
    const q3 = pick(extra.quantities);
    const v3 = Math.round(q3 * extra.unitPrice * 100) / 100;
    lines.push({
      description: extra.description,
      quantity: q3,
      valueUsd: v3,
      hsDeclared: extra.hsDeclared,
    });
  }

  const totalUsd = Math.round(lines.reduce((s, l) => s + l.valueUsd, 0) * 100) / 100;

  return {
    number: `SIM-2026-${numSeq}`,
    date: "2026-11-27",
    currency: "USD",
    supplier: { ...supplier },
    buyer: { ...buyer },
    lines,
    totalUsd,
  };
}
