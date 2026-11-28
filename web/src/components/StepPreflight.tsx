import { formatCop, formatSec, formatUsd, secondsAgo } from "../format";
import type { AnalyzeResponse, AnalyzedLine, MotivoEnvio, RouteId } from "../types";

interface StepPreflightProps {
  result: AnalyzeResponse;
  exemption: boolean;
  motivo: MotivoEnvio | "";
  selectedRoute: RouteId | null;
  loading: boolean;
  onToggleExemption: (checked: boolean) => void;
  onChangeMotivo: (next: MotivoEnvio | "") => void;
  onConfirmHs: (line: AnalyzedLine, hs: string) => void;
  onSelectRoute: (route: RouteId) => void;
  onBackToReview: () => void;
  onContinueToDecision: () => void;
}

function statusBadgeMeta(status: AnalyzeResponse["status"]): { label: string; cls: string } {
  if (status === "READY") return { label: "LISTO PARA DECIDIR", cls: "badge-ok" };
  if (status === "NEEDS_INPUT") return { label: "REQUIERE CONFIRMACIÓN", cls: "badge-warn" };
  return { label: "BLOQUEADO", cls: "badge-block" };
}

function lineStatusChip(line: AnalyzedLine): { label: string; cls: string } {
  if (line.status === "LISTADA") return { label: `LISTADA ${line.ratePct ?? ""}%`.trim(), cls: "chip-ok" };
  if (line.status === "NO_LISTADA") return { label: "NO LISTADA 5%", cls: "chip-neutral" };
  if (line.status === "PROPUESTA") return { label: "PROPUESTA — confirma", cls: "chip-warn" };
  if (line.status === "CONFLICTO") return { label: "CONFLICTO", cls: "chip-block" };
  return { label: "SIN FUENTE: no calculo", cls: "chip-block" };
}

function confidenceLabel(c: "high" | "medium" | "low"): string {
  if (c === "high") return "confianza alta";
  if (c === "medium") return "confianza media";
  return "confianza baja";
}

function ExpedienteIcon({ state }: { state: "OK" | "WARN" | "MISSING" }) {
  if (state === "OK") {
    return (
      <span className="exp-icon exp-ok" aria-label="Completo">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  if (state === "WARN") {
    return (
      <span className="exp-icon exp-warn" aria-label="Pendiente o advertencia">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 5V8.5M8 11.2V11.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 2L14 13H2L8 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="exp-icon exp-block" aria-label="Faltante crítico">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function StepPreflight({
  result,
  exemption,
  motivo,
  selectedRoute,
  loading,
  onToggleExemption,
  onChangeMotivo,
  onConfirmHs,
  onSelectRoute,
  onBackToReview,
  onContinueToDecision,
}: StepPreflightProps) {
  const statusMeta = statusBadgeMeta(result.status);
  const isBlocked = result.status === "BLOCKED" || result.status === "EXTRACTION_FAILED";
  const activeRoute = result.routes.find((r) => r.id === selectedRoute) ?? null;
  const expedienteReady = Boolean(result.expediente?.ready);
  const canContinue =
    result.status === "READY" &&
    expedienteReady &&
    Boolean(activeRoute) &&
    !activeRoute?.unavailable &&
    !loading;

  const isdDiffVs5 =
    result.isd && result.isd.totalIsdUsd !== null
      ? Math.round((result.isd.worstCase5pctUsd - result.isd.totalIsdUsd) * 100) / 100
      : null;

  return (
    <section className="step-section" aria-labelledby="preflight-title">
      <div className="section-head-row">
        <div>
          <h1 id="preflight-title">Resultado del pre-vuelo</h1>
          <p className="subtitle" role="status" aria-live="polite">
            El modelo lee, el código decide · calculado en {formatSec(result.latencyMs.total)} · modelo {result.model}
          </p>
        </div>
        <span className={`badge ${statusMeta.cls}`}>{statusMeta.label}</span>
      </div>

      {isBlocked && (
        <div className="block-panel" role="alert">
          <div className="block-panel-head">
            <h2>Pre-vuelo bloqueado (falla cerrado)</h2>
            <p>
              No se calculan montos ni se habilita la decisión mientras existan inconsistencias en la factura o conflictos de subpartida.
            </p>
          </div>
          <ul className="block-reasons">
            {(result.blockedReasons.length > 0
              ? result.blockedReasons
              : [result.reason ?? "La factura no superó las validaciones deterministas."]
            ).map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <div className="block-panel-actions">
            <button type="button" className="btn btn-primary" onClick={onBackToReview}>
              Volver a revisar datos
            </button>
          </div>
        </div>
      )}

      {result.isd && (
        <div className="isd-hero-card">
          <div className="isd-hero-main">
            <div className="isd-hero-label">ISD total estimado por código</div>
            <div className="isd-hero-value mono">
              {result.isd.totalIsdUsd !== null
                ? formatUsd(result.isd.totalIsdUsd)
                : "SIN FUENTE: no calculo"}
            </div>
            {result.isd.totalIsdUsd === null && (
              <p className="muted mono">
                Conocido: {formatUsd(result.isd.knownIsdUsd)} · Máximo si sin resolver:{" "}
                {formatUsd(result.isd.maxIfUnresolvedUsd)}
              </p>
            )}
            <p className="isd-caveat">
              {result.isd.exemptionApplied
                ? "Exención quincenal de $1.446 aplicada (supuesto pro rata, NO VERIFICADO con contador)."
                : "ISD calculado sin exención de $1.446/quincena (no verificado con contador)."}
            </p>
          </div>

          <div className="isd-hero-side">
            {isdDiffVs5 !== null && (
              <div className="metric-box">
                <span className="muted">Peor caso 5% plano</span>
                <strong className="mono">{formatUsd(result.isd.worstCase5pctUsd)}</strong>
                {isdDiffVs5 > 0 && (
                  <span className="chip chip-ok">
                    Diferencia vs. 5% plano: {formatUsd(isdDiffVs5)}
                  </span>
                )}
              </div>
            )}
            <label className="exemption-toggle">
              <input
                type="checkbox"
                checked={exemption}
                disabled={loading}
                onChange={(e) => onToggleExemption(e.target.checked)}
              />
              <span>Aplicar exención $1.446/quincena</span>
              <span className="badge badge-warn">NO VERIFICADO</span>
            </label>
            <div className="cite-small">
              Fuente listado: Acuerdo MPCEI-2026-0043-A · asOf {result.isd.asOf}
            </div>
          </div>
        </div>
      )}

      {result.lines.length > 0 && (
        <section className="domain-block" aria-labelledby="sec-lines">
          <div className="domain-head">
            <h2 id="sec-lines">Líneas e ISD</h2>
            <span className="muted">Tarifas fijadas por código sobre {result.lines.length} línea(s)</span>
          </div>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Detalle de líneas de factura y cálculo de ISD</caption>
              <thead>
                <tr>
                  <th scope="col">Descripción</th>
                  <th scope="col" className="num">Valor USD</th>
                  <th scope="col">Código HS</th>
                  <th scope="col">Estado y fuente</th>
                  <th scope="col" className="num">ISD</th>
                </tr>
              </thead>
              <tbody>
                {result.lines.map((line) => {
                  const lineCalc = result.isd?.perLine.find((p) => p.index === line.index);
                  const chip = lineStatusChip(line);
                  return (
                    <tr key={line.lineKey ?? line.index}>
                      <td data-label="Descripción">
                        <strong>{line.description}</strong>
                        {line.hsVerified !== undefined && (
                          <span className="cite">
                            {line.hsVerified
                              ? "Coherencia descripción-HS verificada"
                              : "Coherencia descripción-HS no verificada"}
                          </span>
                        )}
                      </td>
                      <td data-label="Valor USD" className="num mono">
                        {formatUsd(line.valueUsd)}
                      </td>
                      <td data-label="Código HS" className="mono">
                        {line.hs ?? "—"}
                      </td>
                      <td data-label="Estado y fuente">
                        <span className={`chip ${chip.cls}`}>{chip.label}</span>
                        <span className="cite">{line.source}</span>
                        {line.status === "NO_LISTADA" && (
                          <span className="cite">5% general por no figurar en el listado</span>
                        )}
                        {(line.status === "SIN_FUENTE" || line.status === "CONFLICTO") && line.reason && (
                          <span className="cite">Motivo: {line.reason}</span>
                        )}
                        {line.status === "PROPUESTA" && line.proposals && line.proposals.length > 0 && (
                          <div className="proposal-list">
                            {line.proposals.map((prop, pIdx) => (
                              <div key={prop.hs} className="proposal-row">
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  disabled={loading}
                                  title={prop.reason}
                                  onClick={() => onConfirmHs(line, prop.hs)}
                                >
                                  {pIdx === 0 ? `Confirmar HS ${prop.hs}` : `Usar ${prop.hs}`}
                                </button>
                                <span className="chip chip-neutral">
                                  {confidenceLabel(prop.confidence)}
                                </span>
                                <span className="cite">{prop.reason}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td data-label="ISD" className="num mono">
                        {lineCalc?.isdUsd !== null && lineCalc?.isdUsd !== undefined
                          ? formatUsd(lineCalc.isdUsd)
                          : "SIN FUENTE"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {result.routes.length > 0 && (
        <section className="domain-block" aria-labelledby="sec-routes">
          <div className="domain-head">
            <h2 id="sec-routes">Comparación de rutas</h2>
            <span className="muted">El ISD es idéntico en todas; cambia comisión y tipo de cambio</span>
          </div>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Comparación de costos y recepción por ruta de pago</caption>
              <thead>
                <tr>
                  <th scope="col">Ruta</th>
                  <th scope="col" className="num">Costo total (comisión + ISD)</th>
                  <th scope="col" className="num">ISD</th>
                  <th scope="col" className="num">Proveedor recibe</th>
                  <th scope="col">Notas y fuentes</th>
                </tr>
              </thead>
              <tbody>
                {result.routes.map((route) => {
                  const isSelected = selectedRoute === route.id;
                  const beloAge = secondsAgo(result.asOf.belo?.asOf);
                  return (
                    <tr
                      key={route.id}
                      className={`route-row ${route.unavailable ? "unavailable" : ""} ${isSelected ? "selected" : ""}`}
                      onClick={() => {
                        if (!route.unavailable) onSelectRoute(route.id);
                      }}
                    >
                      <td data-label="Ruta">
                        <label className="route-radio-label">
                          <input
                            type="radio"
                            name="route"
                            checked={isSelected}
                            disabled={Boolean(route.unavailable)}
                            onChange={() => onSelectRoute(route.id)}
                          />
                          <span>{route.label}</span>
                        </label>
                        {route.simulated && <span className="badge badge-sim">SIMULADA</span>}
                      </td>
                      <td data-label="Costo total" className="num mono">
                        {route.unavailable ? (
                          <span className="chip chip-block">sin cotización</span>
                        ) : route.totalUsd !== null ? (
                          <strong>{formatUsd(route.totalUsd)}</strong>
                        ) : route.costBeforeIsdUsd !== null ? (
                          <span>Comisión {formatUsd(route.costBeforeIsdUsd)} + ISD pendiente</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td data-label="ISD" className="num mono">
                        {route.isdUsd !== null ? formatUsd(route.isdUsd) : "SIN FUENTE"}
                      </td>
                      <td data-label="Proveedor recibe" className="num mono">
                        {route.providerReceives
                          ? route.providerReceives.currency === "COP"
                            ? formatCop(route.providerReceives.amount)
                            : formatUsd(route.providerReceives.amount)
                          : "—"}
                      </td>
                      <td data-label="Notas y fuentes">
                        {route.unavailable ? (
                          <span>{route.unavailableReason ?? "sin cotización"}</span>
                        ) : (
                          <>
                            {route.id === "belo" && (
                              <span className="cite">
                                {result.asOf.belo?.stale
                                  ? `Belo en caché (stale, hace ${beloAge ?? "?"} s)`
                                  : `Belo precio en vivo hace ${beloAge ?? 0} s`}{" "}
                                · TRM diaria {result.asOf.trm?.desde ?? ""}→{result.asOf.trm?.hasta ?? ""}
                              </span>
                            )}
                            {route.notes.map((note) => (
                              <span key={note} className="cite">
                                {note}
                              </span>
                            ))}
                            <span className="cite">{route.timeNote}</span>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {result.expediente && (
        <section className="domain-block" aria-labelledby="sec-exp">
          <div className="domain-head">
            <h2 id="sec-exp">Expediente previo al pago</h2>
            <span className="muted">Checklist de documentos EC ↔ CO</span>
          </div>
          <ul className="checklist">
            {result.expediente.items.map((item) => (
              <li key={item.id} className={`checklist-item state-${item.state.toLowerCase()}`}>
                <ExpedienteIcon state={item.state} />
                <div className="checklist-body">
                  <div className="checklist-title-row">
                    <strong>
                      {item.label} {item.side !== "-" ? `(${item.side})` : ""}
                    </strong>
                    {item.id === "motivo" && item.state !== "OK" && (
                      <div className="inline-action">
                        <label htmlFor="exp-motivo-select" className="sr-only">
                          Seleccionar motivo del envío
                        </label>
                        <select
                          id="exp-motivo-select"
                          value={motivo}
                          disabled={loading}
                          onChange={(e) => onChangeMotivo(e.target.value as MotivoEnvio | "")}
                        >
                          <option value="">Elegir motivo…</option>
                          <option value="importacion">Importación</option>
                          <option value="anticipo">Anticipo</option>
                          <option value="otro">Otro</option>
                        </select>
                      </div>
                    )}
                    {(item.id === "factura" || item.id === "subpartidas") && item.state === "MISSING" && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={onBackToReview}
                      >
                        Editar en factura
                      </button>
                    )}
                  </div>
                  <span className="cite">{item.detail}</span>
                  <span className="cite">Fuente: {item.source}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="step-actions sticky-mobile-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={loading}
          onClick={onBackToReview}
        >
          Volver a revisar datos
        </button>
        <div className="action-with-hint">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canContinue}
            onClick={onContinueToDecision}
          >
            Continuar a decisión
          </button>
          {!canContinue && !isBlocked && (
            <span className="muted action-hint">
              {result.status !== "READY"
                ? "Confirma las subpartidas pendientes antes de continuar."
                : !expedienteReady
                  ? "Corrige los ítems faltantes del expediente."
                  : "Elige una ruta disponible en la tabla."}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
