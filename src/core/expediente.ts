import { checkInvoice } from "./validators";
import type { ExpedienteInput, ExpedienteItem, ExpedienteResult, MotivoEnvio } from "./types";

export const MOTIVOS_ENVIO: readonly MotivoEnvio[] = ["importacion", "anticipo", "otro"];

export function buildExpediente(input: ExpedienteInput): ExpedienteResult {
  const validation = checkInvoice(input.invoice);
  const motivo = input.motivo ?? null;
  const dai = input.daiNumber?.trim() ?? "";
  const isdReady = input.isd.totalIsdUsd !== null && input.isd.perLine.length > 0;
  const priceAsOf = input.priceAsOf?.trim() ?? "";

  const items: ExpedienteItem[] = [
    {
      id: "factura",
      label: "Factura comercial con NIT/RUC, líneas y total",
      side: "-",
      state: validation.blocked ? "MISSING" : validation.issues.length > 0 ? "WARN" : "OK",
      detail: validation.blocked
        ? validation.issues
            .filter((i) => i.severity === "BLOCK")
            .map((i) => i.message)
            .join("; ")
        : validation.issues.length > 0
          ? validation.issues.map((i) => i.message).join("; ")
          : `Factura ${input.invoice.invoiceNumber} válida (${input.invoice.lines.length} líneas, USD ${input.invoice.totalUsd.toFixed(2)})`,
      source: "Banco Pichincha / SRI (R4)",
    },
    {
      id: "subpartidas",
      label: "Subpartida por línea",
      side: "EC",
      state: isdReady ? "OK" : "MISSING",
      detail: isdReady
        ? `${input.isd.perLine.length} línea(s) con subpartida declarada o confirmada`
        : input.isd.blockedReasons.join("; ") || "SIN FUENTE: faltan subpartidas por confirmar",
      source: "Acuerdo MPCEI-2026-0043-A, RO 361 (3-sep-2026)",
    },
    {
      id: "dai",
      label: "DAI / DAS / DAE",
      side: "EC",
      state: dai ? "OK" : motivo === "importacion" ? "MISSING" : "WARN",
      detail: dai
        ? `Declaración aduanera registrada: ${dai}`
        : motivo === "importacion"
          ? "Requerida para motivo importación: falta número de DAI/DAS/DAE"
          : "Requerida si el motivo es importación; pendiente de confirmar",
      source: "Banco Pichincha FAQ (https://www.pichincha.com/transferencias-internacionales)",
    },
    {
      id: "motivo",
      label: "Motivo de envío (catálogo SRI)",
      side: "EC",
      state: motivo && MOTIVOS_ENVIO.includes(motivo) ? "OK" : "MISSING",
      detail:
        motivo && MOTIVOS_ENVIO.includes(motivo)
          ? `Motivo seleccionado: ${motivo}`
          : `Pendiente elegir motivo (${MOTIVOS_ENVIO.join(" | ")})`,
      source: "Banco Pichincha / catálogo SRI",
    },
    {
      id: "formulario_transferencia",
      label: "Formulario transferencia al exterior",
      side: "EC",
      state: validation.blocked ? "MISSING" : "OK",
      detail: validation.blocked
        ? "Plantilla bloqueada hasta corregir inconsistencias de la factura"
        : `Plantilla pre-llenada (simulada) para ${input.invoice.supplierName}`,
      source: "Banco Pichincha (plantilla simulada)",
    },
    {
      id: "calculo_isd",
      label: "Cálculo ISD con fuente",
      side: "EC",
      state: input.isd.totalIsdUsd !== null ? "OK" : "MISSING",
      detail:
        input.isd.totalIsdUsd !== null
          ? `ISD calculado: USD ${input.isd.totalIsdUsd.toFixed(2)} (exención ${input.isd.exemptionApplied ? "ON — NO VERIFICADO" : "OFF"})`
          : `SIN FUENTE: conocido USD ${input.isd.knownIsdUsd.toFixed(2)}, máximo si sin resolver USD ${input.isd.maxIfUnresolvedUsd.toFixed(2)}`,
      source: "SRI / Acuerdo MPCEI-2026-0043-A",
    },
    {
      id: "declaracion_cambio",
      label: "Declaración de cambio / numeral cambiario (ingreso por exportación)",
      side: "CO",
      state: "WARN",
      detail: input.cambioDeclarationAcknowledged
        ? "Proveedor informado de su obligación cambiaria en Colombia; numeral exacto: confirmar"
        : "Qué debe hacer el proveedor en Colombia al recibir divisas; numeral exacto: confirmar",
      source: "BanRep / proveedor Colombia",
    },
    {
      id: "origen_fondos",
      label: "Origen de fondos (G-323)",
      side: "EC",
      state: input.invoice.totalUsd >= 5000 ? "WARN" : "OK",
      detail:
        input.invoice.totalUsd >= 5000
          ? `Monto ≥ USD 5.000 (${input.invoice.totalUsd.toFixed(2)}): banco puede exigir respaldo G-323 de origen de fondos`
          : `Monto < USD 5.000 (${input.invoice.totalUsd.toFixed(2)}): sin umbral G-323 de referencia`,
      source: "Banco Pichincha G-323",
    },
    {
      id: "evidencia_precio",
      label: "Evidencia de precio Belo / TRM",
      side: "-",
      state:
        input.routeId === "belo"
          ? priceAsOf
            ? "OK"
            : "MISSING"
          : "WARN",
      detail:
        input.routeId === "belo"
          ? priceAsOf
            ? `Cotización Belo / TRM con marca de tiempo asOf: ${priceAsOf}`
            : "Ruta Belo seleccionada sin marca de tiempo asOf de precio"
          : "Aplica cuando se selecciona la ruta Belo con cotización en vivo (asOf)",
      source: "API pública Belo / TRM Superfinanciera",
    },
  ];

  const missing = items.filter((item) => item.state === "MISSING").map((item) => item.id);
  const ready = missing.length === 0 && input.isd.totalIsdUsd !== null;

  return { items, missing, ready };
}
