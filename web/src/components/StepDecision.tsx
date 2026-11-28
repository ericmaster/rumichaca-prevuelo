import {
  formatCop,
  formatDateOnlyEs,
  formatDateTimeEs,
  formatHs,
  formatPct,
  formatUsd,
  shortHash,
} from "../format";
import type { AnalyzeResponse, DecideResponse, RouteId } from "../types";
import { BrandMark } from "./BrandMark";

const ROUTE_SHORT_NAME: Record<RouteId, string> = {
  wire: "Transferencia bancaria",
  fintech: "Fintech internacional (SIMULADA)",
  belo: "Belo / COLt (cotización de referencia)",
};

interface StepDecisionProps {
  result: AnalyzeResponse;
  selectedRoute: RouteId;
  ackNoMoney: boolean;
  deciding: boolean;
  decision: DecideResponse | null;
  error: string | null;
  onChangeAck: (checked: boolean) => void;
  onDecide: () => void;
  onDownloadPackage: () => void;
  onBackToPreflight: () => void;
  onResetAll: () => void;
}

export function StepDecision({
  result,
  selectedRoute,
  ackNoMoney,
  deciding,
  decision,
  error,
  onChangeAck,
  onDecide,
  onDownloadPackage,
  onBackToPreflight,
  onResetAll,
}: StepDecisionProps) {
  const route = result.routes.find((r) => r.id === selectedRoute) ?? null;
  const isRefOnlyRoute = Boolean(route?.referenceOnly || selectedRoute === "belo");
  const isRouteEligible = Boolean(
    route &&
      (typeof route.eligibleForRecommendation === "boolean"
        ? route.eligibleForRecommendation && !route.unavailable
        : !route.unavailable && !route.referenceOnly && !route.simulated && route.id !== "belo"),
  );
  const canDecide =
    result.status === "READY" &&
    Boolean(result.expediente?.ready) &&
    Boolean(route) &&
    !route?.unavailable &&
    !isRefOnlyRoute &&
    ackNoMoney &&
    !deciding &&
    !decision;

  const isdLabel = result.isd?.exemptionApplied
    ? "ISD estimado (con exención)"
    : "ISD estimado";

  const linesTotalUsd =
    result.extraction?.totalUsd ??
    result.lines.reduce((sum, l) => sum + (Number.isFinite(l.valueUsd) ? l.valueUsd : 0), 0);

  return (
    <section className="step-section" aria-labelledby="decision-title">
      <div className="page-head">
        <h1 id="decision-title">
          {decision ? "Expediente listo para tu banco" : "Decisión y expediente"}
        </h1>
        <p className="subtitle">
          {decision
            ? "Descarga el comprobante en PDF para tu contador o banco, o guarda el respaldo JSON."
            : "La persona decide. Esta aplicación nunca mueve dinero ni inicia transferencias."}
        </p>
      </div>

      {error && (
        <div className="banner-block" role="alert">
          {error}
        </div>
      )}

      {isRefOnlyRoute && (
        <div className="banner-block" role="alert">
          Belo / COLt es solo cotización de referencia (envío local a cuentas personales; pago a S.A.S. no confirmado). Vuelve al pre-vuelo y elige Transferencia bancaria.
        </div>
      )}

      <div className="decision-summary-card">
        <div className="decision-summary-grid">
          <div className="metric-box">
            <span className="muted">Ruta elegida</span>
            <strong>{route?.label ?? ROUTE_SHORT_NAME[selectedRoute]}</strong>
            {!isRouteEligible && (
              <span className="route-illustrative-warn">
                Ruta ilustrativa: no usar para pagar
              </span>
            )}
          </div>
          <div className="metric-box">
            <span className="muted">{isdLabel}</span>
            <strong className="amount">{formatUsd(result.isd?.totalIsdUsd)}</strong>
          </div>
          <div className="metric-box">
            <span className="muted">Costo total ruta + ISD</span>
            <strong className="amount">{formatUsd(route?.totalUsd)}</strong>
          </div>
          <div className="metric-box">
            <span className="muted">Proveedor recibe</span>
            <strong className="amount">
              {route?.providerReceives
                ? route.providerReceives.currency === "COP"
                  ? formatCop(route.providerReceives.amount)
                  : formatUsd(route.providerReceives.amount)
                : "—"}
            </strong>
          </div>
        </div>
      </div>

      {!decision ? (
        <div key="decision-confirm" className="decision-confirm-box">
          <label className="ack-checkbox">
            <input
              type="checkbox"
              checked={ackNoMoney}
              disabled={deciding || isRefOnlyRoute}
              onChange={(e) => onChangeAck(e.target.checked)}
            />
            <span>Entiendo que esto no mueve dinero</span>
          </label>
          <p className="muted">
            Al registrar tu decisión se guarda un comprobante encadenado con hash y se habilita la descarga del expediente en PDF y JSON.
          </p>
          <div className="step-actions sticky-mobile-actions">
            <button
              key="btn-back"
              type="button"
              className="btn btn-secondary"
              disabled={deciding}
              onClick={onBackToPreflight}
            >
              Volver al pre-vuelo
            </button>
            <button
              key="btn-decide"
              type="button"
              className="btn btn-primary"
              disabled={!canDecide}
              onClick={onDecide}
            >
              {deciding
                ? "Registrando decisión…"
                : `Decido yo: usar ${ROUTE_SHORT_NAME[selectedRoute]}`}
            </button>
          </div>
        </div>
      ) : (
        <div key="decision-done" className="banner-ok decision-done-card" role="status" aria-live="polite">
          <h2>Decisión registrada</h2>
          <p className="decision-date">
            Registrado el {formatDateTimeEs(decision.recordedAt)} (UTC-5) ·{" "}
            {ROUTE_SHORT_NAME[selectedRoute]}
          </p>
          <div className="decision-done-actions">
            <button
              key="btn-pdf"
              type="button"
              className="btn btn-primary decision-pdf-btn"
              onClick={() => window.print()}
            >
              Descargar expediente (PDF)
            </button>
            <button
              key="btn-json"
              type="button"
              className="btn btn-secondary decision-json-btn"
              onClick={onDownloadPackage}
            >
              JSON
            </button>
            <button
              key="btn-reset"
              type="button"
              className="btn-link decision-reset-link"
              onClick={onResetAll}
            >
              Nuevo pre-vuelo
            </button>
          </div>

          <details className="trace-details">
            <summary>Trazabilidad</summary>
            <div className="trace-body mono">
              <div>Registro: {decision.id}</div>
              <div>Hash de decisión: {decision.hash}</div>
              <div>Hash anterior: {decision.prevHash}</div>
              <div>Hash de análisis: {result.inputHash}</div>
              <div>Short: {shortHash(decision.hash)} · {shortHash(decision.prevHash)}</div>
            </div>
          </details>
        </div>
      )}

      {/* Vista imprimible / PDF (oculta en pantalla, visible en @media print) */}
      <article className="print-expediente" aria-hidden="true">
        <header className="print-header">
          <BrandMark />
          <span className="print-stamp">DOCUMENTO SIMULADO · NO MUEVE DINERO</span>
        </header>

        <h1 className="print-title">Expediente de pre-vuelo Ecuador → Colombia</h1>
        <p className="print-meta">
          Emitido: {formatDateTimeEs(decision?.recordedAt ?? new Date().toISOString())} (UTC-5) · Factura{" "}
          {result.extraction?.number ?? "—"} · Moneda {result.extraction?.currency ?? "USD"}
        </p>

        <div className="print-parties">
          <div>
            <strong>Comprador (Ecuador):</strong> {result.extraction?.buyer.name ?? "—"} (RUC{" "}
            {result.extraction?.buyer.taxId ?? "—"})
          </div>
          <div>
            <strong>Proveedor (Colombia):</strong> {result.extraction?.supplier.name ?? "—"} (NIT{" "}
            {result.extraction?.supplier.taxId ?? "—"})
          </div>
        </div>

        <h2>Resumen de pago e ISD</h2>
        <table className="print-table">
          <tbody>
            <tr>
              <th>Ruta elegida</th>
              <td>
                {route?.label ?? ROUTE_SHORT_NAME[selectedRoute]}
                {!isRouteEligible && (
                  <div className="print-illustrative-warn">
                    Ruta ilustrativa: no usar para pagar
                  </div>
                )}
              </td>
              <th>Proveedor recibe</th>
              <td className="amount">
                {route?.providerReceives
                  ? route.providerReceives.currency === "COP"
                    ? formatCop(route.providerReceives.amount)
                    : formatUsd(route.providerReceives.amount)
                  : "—"}
              </td>
            </tr>
            <tr>
              <th>ISD estimado</th>
              <td className="amount">{formatUsd(result.isd?.totalIsdUsd)}</td>
              <th>Costo total (ruta + ISD)</th>
              <td className="amount">{formatUsd(route?.totalUsd)}</td>
            </tr>
          </tbody>
        </table>

        <h2>Líneas de factura e ISD</h2>
        <table className="print-table">
          <thead>
            <tr>
              <th>Descripción</th>
              <th className="num">Valor USD</th>
              <th>Subpartida HS</th>
              <th>Tarifa</th>
              <th className="num">ISD</th>
              <th>Fuente</th>
            </tr>
          </thead>
          <tbody>
            {result.lines.map((l) => {
              const lc = result.isd?.perLine.find((p) => p.index === l.index);
              return (
                <tr key={l.index}>
                  <td>{l.description}</td>
                  <td className="num amount">{formatUsd(l.valueUsd)}</td>
                  <td className="amount nowrap">{formatHs(l.hs)}</td>
                  <td className="amount nowrap">{formatPct(l.ratePct)}</td>
                  <td className="num amount">{formatUsd(lc?.isdUsd)}</td>
                  <td>{l.source}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="print-total-row">
              <th>Total</th>
              <td className="num amount">
                <strong>{formatUsd(linesTotalUsd)}</strong>
              </td>
              <td />
              <td />
              <td className="num amount">
                <strong>{formatUsd(result.isd?.totalIsdUsd)}</strong>
              </td>
              <td />
            </tr>
          </tfoot>
        </table>

        {result.expediente && (
          <>
            <h2>Checklist de expediente</h2>
            <table className="print-table">
              <thead>
                <tr>
                  <th>Lado</th>
                  <th>Documento / requisito</th>
                  <th>Estado</th>
                  <th>Detalle y fuente</th>
                </tr>
              </thead>
              <tbody>
                {result.expediente.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.side === "EC"
                        ? "Ecuador"
                        : item.side === "CO"
                          ? "Colombia"
                          : "General"}
                    </td>
                    <td>{item.label}</td>
                    <td>
                      {item.state === "OK"
                        ? "Listo"
                        : item.id === "motivo" && item.state === "WARN"
                          ? "Opcional"
                          : item.state === "WARN"
                            ? "Pendiente"
                            : "Faltante"}
                    </td>
                    <td>
                      {item.detail.replace(/^Pendiente:\s*/i, "")} ({item.source})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <footer className="print-footer">
          <p>
            Calculado sin exención (caso conservador). La exención de $1.446/quincena puede reducirlo; confírmalo con tu banco o contador.
          </p>
          <p>
            Listado ISD: Acuerdo MPCEI-2026-0043-A (vigente desde{" "}
            {formatDateOnlyEs(result.isd?.asOf)}) · Análisis {shortHash(result.inputHash)}
            {decision ? ` · Decisión ${shortHash(decision.hash)}` : ""}
          </p>
        </footer>
      </article>
    </section>
  );
}
