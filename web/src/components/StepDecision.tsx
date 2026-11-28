import { formatCop, formatUsd, shortHash } from "../format";
import type { AnalyzeResponse, DecideResponse, RouteId } from "../types";

const ROUTE_SHORT_NAME: Record<RouteId, string> = {
  wire: "Transferencia bancaria",
  fintech: "Fintech (SIMULADA)",
  belo: "Belo / COLt",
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
  const canDecide =
    result.status === "READY" &&
    Boolean(result.expediente?.ready) &&
    Boolean(route) &&
    !route?.unavailable &&
    ackNoMoney &&
    !deciding &&
    !decision;

  return (
    <section className="step-section" aria-labelledby="decision-title">
      <div className="page-head">
        <h1 id="decision-title">Decisión y paquete de expediente</h1>
        <p className="subtitle">
          La persona decide. Esta aplicación nunca mueve dinero ni inicia transferencias bancarias.
        </p>
      </div>

      {error && (
        <div className="banner-block" role="alert">
          {error}
        </div>
      )}

      <div className="decision-summary-card">
        <div className="decision-summary-grid">
          <div className="metric-box">
            <span className="muted">Ruta elegida</span>
            <strong>{route?.label ?? ROUTE_SHORT_NAME[selectedRoute]}</strong>
            {route?.simulated && <span className="badge badge-sim">SIMULADA</span>}
          </div>
          <div className="metric-box">
            <span className="muted">ISD (sin exención)</span>
            <strong className="mono">{formatUsd(result.isd?.totalIsdUsd)}</strong>
          </div>
          <div className="metric-box">
            <span className="muted">Costo total ruta + ISD</span>
            <strong className="mono">{formatUsd(route?.totalUsd)}</strong>
          </div>
          <div className="metric-box">
            <span className="muted">Proveedor recibe</span>
            <strong className="mono">
              {route?.providerReceives
                ? route.providerReceives.currency === "COP"
                  ? formatCop(route.providerReceives.amount)
                  : formatUsd(route.providerReceives.amount)
                : "—"}
            </strong>
          </div>
        </div>
        <p className="cite">
          Hash del análisis (SHA-256): <span className="mono">{shortHash(result.inputHash)}</span> · ISD calculado sin exención de $1.446/quincena (no verificado con contador).
        </p>
      </div>

      {!decision ? (
        <div className="decision-confirm-box">
          <label className="ack-checkbox">
            <input
              type="checkbox"
              checked={ackNoMoney}
              disabled={deciding}
              onChange={(e) => onChangeAck(e.target.checked)}
            />
            <span>Entiendo que esto no mueve dinero</span>
          </label>
          <p className="muted">
            Al registrar tu decisión se guarda un registro de auditoría encadenado con hash y se habilita la descarga del paquete JSON.
          </p>
          <div className="step-actions sticky-mobile-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={deciding}
              onClick={onBackToPreflight}
            >
              Volver al pre-vuelo
            </button>
            <button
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
        <div className="banner-ok decision-done-card" role="status" aria-live="polite">
          <h2>Decisión registrada · No se movió dinero</h2>
          <p className="mono">
            Hash de registro: {shortHash(decision.hash)} · Anterior: {shortHash(decision.prevHash)}
          </p>
          <p className="muted">
            Fecha de registro: {decision.recordedAt} · Esta aplicación nunca mueve dinero.
          </p>
          <div className="step-actions">
            <button type="button" className="btn btn-primary" onClick={onDownloadPackage}>
              Descargar paquete (JSON)
            </button>
            <button type="button" className="btn btn-secondary" onClick={onResetAll}>
              Nuevo pre-vuelo
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
