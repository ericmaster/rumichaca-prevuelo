import { checkInvoice } from "./validators";
import type { ExpedienteInput, ExpedienteItem, ExpedienteResult, MotivoEnvio } from "./types";

export const MOTIVOS_ENVIO: readonly MotivoEnvio[] = ["importacion", "anticipo", "otro"];

export function buildExpediente(input: ExpedienteInput): ExpedienteResult {
  const validation = checkInvoice(input.invoice);
  const extraIssues = input.extraIssues ?? [];
  const allIssues = [...validation.issues, ...extraIssues];
  const hasBlocking = validation.blocked || allIssues.some((i) => i.severity === "BLOCK");
  const motivo = input.motivo ?? null;
  const dai = input.daiNumber?.trim() ?? "";
  const isdReady = input.isd.totalIsdUsd !== null && input.isd.perLine.length > 0;
  const priceAsOf = input.priceAsOf?.trim() ?? "";

  const items: ExpedienteItem[] = [
    {
      id: "factura",
      label: "Factura comercial con NIT/RUC, líneas y total",
      side: "-",
      state: hasBlocking ? "MISSING" : allIssues.length > 0 ? "WARN" : "OK",
      detail: hasBlocking
        ? allIssues
            .filter((i) => i.severity === "BLOCK")
            .map((i) => i.message)
            .join("; ")
        : allIssues.length > 0
          ? allIssues.map((i) => i.message).join("; ")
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
      state: dai ? "OK" : "WARN",
      detail: dai
        ? `Declaración aduanera registrada: ${dai}`
        : motivo === "importacion"
          ? "Pendiente: lo aporta tu contador/banco (requerida para importación)"
          : "Pendiente: lo aporta tu contador/banco (requerida si el motivo es importación)",
      source: "Banco Pichincha FAQ (https://www.pichincha.com/transferencias-internacionales)",
    },
    {
      id: "motivo",
      label: "Motivo de envío (catálogo SRI)",
      side: "EC",
      state: motivo && MOTIVOS_ENVIO.includes(motivo) ? "OK" : "WARN",
      detail:
        motivo && MOTIVOS_ENVIO.includes(motivo)
          ? `Motivo seleccionado: ${motivo}`
          : "Pendiente: lo aporta tu contador/banco (opcional elegirlo arriba)",
      source: "Banco Pichincha / catálogo SRI",
    },
    {
      id: "formulario_transferencia",
      label: "Formulario transferencia al exterior",
      side: "EC",
      state: hasBlocking ? "MISSING" : "OK",
      detail: hasBlocking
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
          ? `ISD calculado: USD ${input.isd.totalIsdUsd.toFixed(2)} (${input.isd.exemptionApplied ? "con exención — NO VERIFICADO" : "sin exención"})`
          : `SIN FUENTE: conocido USD ${input.isd.knownIsdUsd.toFixed(2)}, máximo si sin resolver USD ${input.isd.maxIfUnresolvedUsd.toFixed(2)}`,
      source: "SRI / Acuerdo MPCEI-2026-0043-A",
    },
    {
      id: "declaracion_cambio",
      label: "Declaración de cambio / numeral cambiario (ingreso por exportación)",
      side: "CO",
      state: "WARN",
      detail: input.cambioDeclarationAcknowledged
        ? "Pendiente: lo aporta tu contador/banco — proveedor informado de su obligación cambiaria en Colombia; numeral exacto: confirmar"
        : "Pendiente: lo aporta tu contador/banco — obligación cambiaria del proveedor en Colombia; numeral exacto: confirmar",
      source: "BanRep / proveedor Colombia",
    },
    {
      id: "origen_fondos",
      label: "Origen de fondos (G-323)",
      side: "EC",
      state: input.invoice.totalUsd >= 5000 ? "WARN" : "OK",
      detail:
        input.invoice.totalUsd >= 5000
          ? `Monto ≥ USD 5.000 (${input.invoice.totalUsd.toFixed(2)}): posible respaldo G-323 (umbral por confirmar con el banco)`
          : `Monto < USD 5.000 (${input.invoice.totalUsd.toFixed(2)}): umbral G-323 por confirmar con el banco`,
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
          : "Aplica cuando se selecciona la ruta Belo con cotización Belo (en vivo) y TRM diaria (asOf)",
      source: "API pública Belo / TRM Superfinanciera",
    },
  ];

  const missing = items.filter((item) => item.state === "MISSING").map((item) => item.id);
  const ready = missing.length === 0 && input.isd.totalIsdUsd !== null;

  return { items, missing, ready };
}
