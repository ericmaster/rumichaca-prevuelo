import { useState } from "react";
import {
  BELO_STALE_SHORT_MAX_SEC,
  formatBeloFallbackLabel,
  formatCop,
  formatDateOnlyEs,
  formatDateTimeEs,
  formatHs,
  formatNumberEs,
  formatPct,
  formatSec,
  formatUsd,
  secondsAgo,
} from "../format";
import type {
  AnalyzeResponse,
  AnalyzedLine,
  ExpedienteItem,
  MotivoEnvio,
  RouteId,
  RouteQuote,
} from "../types";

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
  onRetryPrices: () => void;
  onBackToReview: () => void;
  onContinueToDecision: () => void;
}

const ROUTE_SHORT_LABEL: Record<RouteId, string> = {
  wire: "Transferencia bancaria",
  fintech: "Fintech internacional (SIMULADA)",
  belo: "Belo / COLt (cotización de referencia)",
};

function isRouteEligible(route: RouteQuote): boolean {
  if (typeof route.eligibleForRecommendation === "boolean") {
    return route.eligibleForRecommendation && !route.unavailable;
  }
  return !route.unavailable && !route.referenceOnly && !route.simulated && route.id !== "belo";
}

function statusBadgeMeta(status: AnalyzeResponse["status"]): { label: string; cls: string } {
  if (status === "READY") return { label: "Listo para decidir", cls: "badge-ok" };
  if (status === "NEEDS_INPUT") return { label: "Requiere confirmación", cls: "badge-warn" };
  return { label: "Bloqueado", cls: "badge-block" };
}

function lineStatusInfo(line: AnalyzedLine): { label: string; dotCls: string } {
  if (line.status === "LISTADA") {
    return { label: `Listada ${formatPct(line.ratePct)}`, dotCls: "dot-ok" };
  }
  if (line.status === "NO_LISTADA") {
    return { label: "No listada 5\u00A0%", dotCls: "dot-neutral" };
  }
  if (line.status === "PROPUESTA") {
    return { label: "Propuesta por confirmar", dotCls: "dot-warn" };
  }
  if (line.status === "CONFLICTO") {
    return { label: "Conflicto", dotCls: "dot-block" };
  }
  return { label: "SIN FUENTE", dotCls: "dot-block" };
}

function conciseLineSource(line: AnalyzedLine): string {
  if (line.status === "LISTADA") {
    return "Acuerdo 0043-A";
  }
  if (line.status === "NO_LISTADA") {
    return "SRI: tarifa general 5\u00A0%";
  }
  if (line.status === "PROPUESTA") {
    return "Propuesta de subpartida pendiente de confirmar";
  }
  if (line.reason) return line.reason;
  return line.source;
}

function buildPymeIsdSentence(result: AnalyzeResponse): string | null {
  if (!result.isd || result.isd.totalIsdUsd === null) return null;
  const listed25 = result.lines.filter((l) => l.status === "LISTADA" && l.ratePct === 2.5).length;
  const listed0 = result.lines.filter((l) => l.status === "LISTADA" && l.ratePct === 0).length;
  const general5 = result.lines.filter((l) => l.status === "NO_LISTADA").length;

  const parts: string[] = [];
  if (listed25 > 0) {
    parts.push(
      `${listed25} ${listed25 === 1 ? "línea paga" : "líneas pagan"} 2,5\u00A0% porque está en el listado oficial`,
    );
  }
  if (listed0 > 0) {
    parts.push(`${listed0} ${listed0 === 1 ? "línea paga" : "líneas pagan"} 0\u00A0%`);
  }
  if (general5 > 0) {
    parts.push(`${general5} ${general5 === 1 ? "paga" : "pagan"} 5\u00A0% general`);
  }

  const base = `Pagarás ${formatUsd(result.isd.totalIsdUsd)} de ISD.`;
  return parts.length > 0 ? `${base} ${parts.join(" y ")}.` : base;
}

function confidenceLabel(c: "high" | "medium" | "low"): string {
  if (c === "high") return "confianza alta";
  if (c === "medium") return "confianza media";
  return "confianza baja";
}

function ExpedienteIcon({
  state,
  optional,
}: {
  state: "OK" | "WARN" | "MISSING";
  optional?: boolean;
}) {
  if (state === "OK") {
    return (
      <span className="exp-icon exp-ok" aria-label="Completo">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  if (optional) {
    return (
      <span className="exp-icon exp-optional" aria-label="Opcional">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5.5 8H10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (state === "WARN") {
    return (
      <span className="exp-icon exp-warn" aria-label="Pendiente">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M8 5V8.5M8 11.2V11.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M8 2L14 13H2L8 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="exp-icon exp-block" aria-label="Faltante crítico">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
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
  onRetryPrices,
  onBackToReview,
  onContinueToDecision,
}: StepPreflightProps) {
  const [checklistOpen, setChecklistOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );

  const statusMeta = statusBadgeMeta(result.status);
  const isBlocked = result.status === "BLOCKED" || result.status === "EXTRACTION_FAILED";
  const hasTotalMismatch = result.issues.some((i) => i.code === "TOTAL_MISMATCH");

  const activeRoute = result.routes.find((r) => r.id === selectedRoute) ?? null;
  const activeRouteIsRefOnly = Boolean(
    activeRoute && (activeRoute.referenceOnly || activeRoute.id === "belo"),
  );
  const activeRouteIsEligible = Boolean(activeRoute && isRouteEligible(activeRoute));
  const expedienteReady = Boolean(result.expediente?.ready);
  const canContinue =
    result.status === "READY" &&
    expedienteReady &&
    Boolean(activeRoute) &&
    !activeRoute?.unavailable &&
    !activeRouteIsRefOnly &&
    !loading;

  const eligibleRoutes = result.routes.filter((r) => isRouteEligible(r) && r.totalUsd !== null);
  const recommendedRoute =
    eligibleRoutes.length > 0
      ? [...eligibleRoutes].sort((a, b) => (a.totalUsd ?? Infinity) - (b.totalUsd ?? Infinity))[0]
      : null;

  const isdDiffVs5 =
    !isBlocked && result.isd && result.isd.totalIsdUsd !== null
      ? Math.round((result.isd.worstCase5pctUsd - result.isd.totalIsdUsd) * 100) / 100
      : null;

  const pymeIsdText = !isBlocked ? buildPymeIsdSentence(result) : null;

  const expItems = result.expediente?.items ?? [];
  const okItems = expItems.filter((i) => i.state === "OK");
  const pendingItems = expItems.filter((i) => i.state !== "OK");
  const okCount = okItems.length;
  const pendingCount = pendingItems.filter((i) => !(i.id === "motivo" && i.state === "WARN")).length;
  const okLabel = `${okCount} ${okCount === 1 ? "listo" : "listos"}`;
  const pendingLabel = `${pendingCount} ${pendingCount === 1 ? "pendiente" : "pendientes"}`;
  const groupedPending: Array<{ title: string; items: ExpedienteItem[] }> = [
    { title: "Ecuador", items: pendingItems.filter((i) => i.side === "EC") },
    { title: "Colombia", items: pendingItems.filter((i) => i.side === "CO") },
    { title: "General", items: pendingItems.filter((i) => i.side === "-") },
  ].filter((g) => g.items.length > 0);

  function renderChecklistItem(item: ExpedienteItem) {
    const isOptionalMotivo = item.id === "motivo" && item.state === "WARN";
    return (
      <li key={item.id} className={`checklist-item state-${item.state.toLowerCase()}`}>
        <ExpedienteIcon state={item.state} optional={isOptionalMotivo} />
        <div className="checklist-body">
          <div className="checklist-title-row">
            <span className="checklist-label-wrap">
              <strong>{item.label}</strong>
              <span
                className="info-tip"
                title={`Fuente: ${item.source}`}
                aria-label={`Fuente: ${item.source}`}
              >
                ⓘ
              </span>
            </span>
            {item.id === "motivo" && item.state !== "OK" && !isBlocked && (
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
                  <option value="importacion">Importación de bienes</option>
                  <option value="anticipo">Anticipo a proveedor</option>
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
                Editar
              </button>
            )}
          </div>
          <span className="cite">{item.detail}</span>
        </div>
      </li>
    );
  }

  return (
    <section className="step-section" aria-labelledby="preflight-title">
      <div className="section-head-row">
        <div>
          <h1 id="preflight-title">Resultado del pre-vuelo</h1>
          <p className="subtitle" role="status" aria-live="polite">
            El modelo leyó la factura; el código fijó el ISD con el listado oficial ·{" "}
            {formatSec(result.latencyMs.total)}{" "}
            <span
              className="info-tip"
              title={`Modelo de lectura: ${result.model}`}
              aria-label={`Modelo de lectura: ${result.model}`}
            >
              ⓘ
            </span>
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
        </div>
      )}

      <div className="preflight-layout">
        <div className={`preflight-main preflight-cards-wrap ${isBlocked ? "is-dimmed" : ""}`}>
          {result.isd && (
            <div className="isd-hero-card">
              <div className="isd-hero-main">
                <div className="isd-hero-label">ISD estimado por código</div>
                <div className="isd-hero-value amount">
                  {!isBlocked && result.isd.totalIsdUsd !== null
                    ? formatUsd(result.isd.totalIsdUsd)
                    : "SIN FUENTE: no calculo"}
                </div>

                {pymeIsdText && <p className="isd-pyme-copy">{pymeIsdText}</p>}

                {!isBlocked && result.isd.totalIsdUsd !== null && recommendedRoute && (
                  <p className="answer-line">
                    Ruta con precio verificado: <strong>{recommendedRoute.label}</strong> —{" "}
                    <strong className="amount">{formatUsd(recommendedRoute.totalUsd)}</strong> en total
                    (comisión + ISD). Las otras dos son referencia.
                  </p>
                )}
              </div>

              <div className="isd-hero-side">
                {!isBlocked && isdDiffVs5 !== null && (
                  <div className="metric-box">
                    <span className="muted">Peor caso 5{"\u00A0"}% plano</span>
                    <strong className="amount">{formatUsd(result.isd.worstCase5pctUsd)}</strong>
                    {isdDiffVs5 > 0 && (
                      <span className="status-inline status-ok">
                        <span className="status-dot" aria-hidden="true" />
                        Diferencia vs. 5{"\u00A0"}% plano: {formatUsd(isdDiffVs5)}
                      </span>
                    )}
                  </div>
                )}

                <label className="exemption-toggle">
                  <input
                    type="checkbox"
                    checked={exemption}
                    disabled={loading || isBlocked}
                    onChange={(e) => onToggleExemption(e.target.checked)}
                  />
                  <span>Aplicar exención $1.446/quincena</span>
                  <span className="badge badge-warn">NO VERIFICADO</span>
                </label>

                <div className="cite-small">
                  Listado oficial: Acuerdo MPCEI-2026-0043-A · vigente desde{" "}
                  {formatDateOnlyEs(result.isd.asOf)}
                </div>
              </div>
            </div>
          )}

          {result.lines.length > 0 && (
            <section className="domain-block" aria-labelledby="sec-lines">
              <div className="domain-head">
                <h2 id="sec-lines">Líneas e ISD</h2>
                <span className="muted">
                  {result.lines.length} {result.lines.length === 1 ? "línea revisada" : "líneas revisadas"} con el listado oficial
                </span>
              </div>

              <div className="lines-desktop-only">
                <table className="clean-table">
                  <caption className="sr-only">Detalle de líneas de factura y cálculo de ISD</caption>
                  <thead>
                    <tr>
                      <th scope="col">Descripción</th>
                      <th scope="col" className="num">Valor USD</th>
                      <th scope="col">Subpartida HS</th>
                      <th scope="col">Estado y fuente</th>
                      <th scope="col" className="num">ISD</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.lines.map((line) => {
                      const lineCalc = result.isd?.perLine.find((p) => p.index === line.index);
                      const status = lineStatusInfo(line);
                      const showIsd = !isBlocked && lineCalc?.isdUsd !== null && lineCalc?.isdUsd !== undefined;
                      return (
                        <tr key={line.lineKey ?? line.index}>
                          <td>
                            <strong>{line.description}</strong>
                            {line.hsVerified === false && (
                              <span className="cite">Coherencia descripción-HS no verificada</span>
                            )}
                          </td>
                          <td className="num amount">{formatUsd(line.valueUsd)}</td>
                          <td className="mono">{formatHs(line.hs)}</td>
                          <td>
                            <span className="status-inline">
                              <span className={`status-dot ${status.dotCls}`} aria-hidden="true" />
                              <strong>{status.label}</strong>
                            </span>
                            <span className="cite">
                              {line.status === "LISTADA" ? (
                                <span className="nowrap">
                                  {conciseLineSource(line)}{" "}
                                  <span
                                    className="info-tip"
                                    title={line.source}
                                    aria-label={line.source}
                                  >
                                    ⓘ
                                  </span>
                                </span>
                              ) : (
                                conciseLineSource(line)
                              )}
                            </span>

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
                                      {pIdx === 0
                                        ? `Confirmar HS ${formatHs(prop.hs)}`
                                        : `Usar ${formatHs(prop.hs)}`}
                                    </button>
                                    <span className="muted">{confidenceLabel(prop.confidence)}</span>
                                    <span className="cite">{prop.reason}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="num amount">
                            {showIsd ? (
                              formatUsd(lineCalc.isdUsd)
                            ) : (
                              <span className="muted" aria-label="bloqueado">
                                —
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="lines-mobile-only">
                {result.lines.map((line) => {
                  const lineCalc = result.isd?.perLine.find((p) => p.index === line.index);
                  const status = lineStatusInfo(line);
                  const showIsd = !isBlocked && lineCalc?.isdUsd !== null && lineCalc?.isdUsd !== undefined;
                  return (
                    <div key={line.lineKey ?? line.index} className="line-mobile-row">
                      <div className="line-mobile-title">{line.description}</div>
                      <div className="line-mobile-meta">
                        <span className="mono">{formatHs(line.hs)}</span>
                        <span>·</span>
                        <span>{line.ratePct !== null ? formatPct(line.ratePct) : status.label}</span>
                        <span>·</span>
                        <strong className="amount" aria-label={showIsd ? undefined : "bloqueado"}>
                          {showIsd ? formatUsd(lineCalc.isdUsd) : "—"}
                        </strong>
                      </div>
                      <details className="inline-details">
                        <summary>Fuente</summary>
                        <p className="cite">{conciseLineSource(line)}</p>
                      </details>
                      {line.status === "PROPUESTA" && line.proposals && line.proposals.length > 0 && (
                        <div className="proposal-list">
                          {line.proposals.map((prop, pIdx) => (
                            <div key={prop.hs} className="proposal-row">
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={loading}
                                onClick={() => onConfirmHs(line, prop.hs)}
                              >
                                {pIdx === 0
                                  ? `Confirmar HS ${formatHs(prop.hs)}`
                                  : `Usar ${formatHs(prop.hs)}`}
                              </button>
                              <span className="cite">{prop.reason}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {result.routes.length > 0 && (
            <section className="domain-block" aria-labelledby="sec-routes">
              <div className="domain-head">
                <h2 id="sec-routes">Comparación de rutas</h2>
                <span className="muted">El ISD es idéntico en todas; cambia comisión y tipo de cambio</span>
              </div>

              {isBlocked || result.isd?.totalIsdUsd === null ? (
                <div className="routes-empty-row">
                  {hasTotalMismatch
                    ? "Rutas no comparadas: corrige el total para continuar."
                    : isBlocked
                      ? "Rutas no comparadas: corrige los errores de la factura para continuar."
                      : "Rutas no comparadas: confirma las subpartidas pendientes para continuar."}
                </div>
              ) : (
                <div className="routes-list" role="radiogroup" aria-label="Rutas de pago disponibles">
                  {result.routes.map((route) => {
                    const isSelected = selectedRoute === route.id;
                    const isEligible = isRouteEligible(route);
                    const isRecommended = recommendedRoute?.id === route.id;
                    const isBeloRef = Boolean(route.referenceOnly || route.id === "belo");
                    const isFintechSim = route.id === "fintech" || Boolean(route.simulated);
                    const beloAge = result.asOf.belo?.ageSec ?? secondsAgo(result.asOf.belo?.asOf);
                    const beloAgeMin =
                      beloAge !== null ? Math.max(1, Math.round(beloAge / 60)) : null;
                    const beloIsStale = Boolean(result.asOf.belo?.stale);
                    const beloIsOldFallback =
                      beloIsStale && beloAge !== null && beloAge > BELO_STALE_SHORT_MAX_SEC;
                    const beloFallbackText =
                      beloIsOldFallback && beloAge !== null
                        ? formatBeloFallbackLabel(beloAge)
                        : null;
                    const beloAsOfFormatted = result.asOf.belo?.asOf
                      ? formatDateTimeEs(result.asOf.belo.asOf)
                      : null;
                    const beloShortfall = route.providerReceivesUsd?.shortfallUsd ?? 0;
                    const invoiceTotalUsd =
                      result.extraction?.totalUsd ??
                      (route.providerReceivesUsd
                        ? Math.round((route.providerReceivesUsd.amount + beloShortfall) * 100) / 100
                        : null);
                    const detailNotes = [
                      ...(!route.unavailable && route.costBeforeIsdUsd !== null
                        ? [
                            `Comisión/spread ${formatUsd(route.costBeforeIsdUsd)} + ISD ${formatUsd(route.isdUsd)}`,
                          ]
                        : []),
                      ...(route.id === "belo" && !route.unavailable
                        ? [
                            `${
                              beloFallbackText
                                ? `${beloFallbackText}${beloAsOfFormatted ? ` (asOf ${beloAsOfFormatted}\u00A0UTC-5)` : ""}`
                                : beloIsStale
                                  ? `Cotización de hace ${beloAgeMin ?? 1}\u00A0min`
                                  : `Belo precio en vivo hace ${beloAge ?? 0}\u00A0s`
                            } · TRM diaria ${result.asOf.trm?.desde ?? ""}→${result.asOf.trm?.hasta ?? ""}`,
                          ]
                        : []),
                      ...route.notes.filter(
                        (n) =>
                          !n.startsWith("Cotización de referencia") &&
                          !n.startsWith("Precio ilustrativo"),
                      ),
                      route.timeNote,
                    ];

                    return (
                      <label
                        key={route.id}
                        className={`route-card ${route.unavailable ? "unavailable" : ""} ${isSelected ? "selected" : ""} ${!isEligible && !route.unavailable ? "is-non-eligible" : ""}`}
                      >
                        <div className="route-card-top">
                          <div className="route-card-left">
                            <input
                              type="radio"
                              name="route"
                              className="route-radio-input"
                              checked={isSelected}
                              disabled={Boolean(route.unavailable)}
                              onChange={() => onSelectRoute(route.id)}
                            />
                            <div className="route-card-name-wrap">
                              <span className="route-card-name">{route.label}</span>
                              {isRecommended && (
                                <span className="badge badge-ok">Precio con fuente</span>
                              )}
                            </div>
                          </div>

                          <div className="route-card-right">
                            {route.unavailable ? (
                              <span className="muted">Sin cotización</span>
                            ) : (
                              <strong className="route-card-total amount">
                                {formatUsd(route.totalUsd)}
                              </strong>
                            )}
                          </div>
                        </div>

                        <div className="route-card-sub">
                          <div className="route-receives-wrap">
                            <span>
                              Proveedor recibe{" "}
                              <strong className="amount">
                                {route.providerReceives
                                  ? route.providerReceives.currency === "COP"
                                    ? formatCop(route.providerReceives.amount)
                                    : formatUsd(route.providerReceives.amount)
                                  : "—"}
                              </strong>
                            </span>
                            {route.providerReceives?.currency === "COP" && (
                              <span
                                className="route-cop-equiv"
                                title={route.providerReceivesUsd?.source ?? undefined}
                              >
                                {route.providerReceivesUsd?.asOf ? (
                                  <>
                                    ≈ <span className="amount">{formatUsd(route.providerReceivesUsd.amount)}</span> a TRM{" "}
                                    <span className="amount">
                                      {formatNumberEs(route.providerReceivesUsd.trmRate, 2)}
                                    </span>{" "}
                                    ({formatDateOnlyEs(route.providerReceivesUsd.asOf)})
                                  </>
                                ) : (
                                  "SIN FUENTE: no comparo en USD"
                                )}
                              </span>
                            )}
                            {route.providerReceivesUsd?.asOf && beloShortfall > 0 && (
                              <span className="route-shortfall-warn">
                                No cubre la factura: faltan ≈{" "}
                                <span className="amount">{formatUsd(beloShortfall)}</span>
                                {route.providerReceivesUsd.requiredSendUsd &&
                                invoiceTotalUsd !== null ? (
                                  <>
                                    {" · "}Para que reciba{" "}
                                    <span className="amount">{formatUsd(invoiceTotalUsd)}</span>{" "}
                                    completos, enviarías ≈{" "}
                                    <span className="amount">
                                      {formatUsd(route.providerReceivesUsd.requiredSendUsd)}
                                    </span>
                                  </>
                                ) : null}
                              </span>
                            )}
                          </div>
                          {!route.unavailable && route.costBeforeIsdUsd !== null && (
                            <span className="muted route-card-breakdown">
                              Comisión/spread{" "}
                              <span className="amount">{formatUsd(route.costBeforeIsdUsd)}</span> + ISD{" "}
                              <span className="amount">{formatUsd(route.isdUsd)}</span>
                            </span>
                          )}
                        </div>

                        {isFintechSim && !route.unavailable && (
                          <div className="route-ref-fixed is-illustrative">
                            Precio ilustrativo · no comparable
                          </div>
                        )}

                        {isBeloRef && !route.unavailable && (
                          <div className="route-ref-fixed">
                            Cotización de referencia · pago a S.A.S. no confirmado
                            {beloFallbackText
                              ? ` · ${beloFallbackText}${beloAsOfFormatted ? ` (${beloAsOfFormatted})` : ""}`
                              : beloIsStale && beloAgeMin !== null
                                ? ` · Cotización de hace ${beloAgeMin}\u00A0min`
                                : ""}
                          </div>
                        )}

                        {isBeloRef && isSelected && !route.unavailable && (
                          <div className="route-ref-warning" role="alert">
                            Esta ruta es solo cotización de referencia y no está habilitada para decidir pago a una S.A.S.: el envío local de Belo va a cuentas personales (corporativas solo en EE. UU.) y COLt para usuarios de Ecuador no está confirmado. Elige Transferencia bancaria para continuar.
                          </div>
                        )}

                        {route.unavailable ? (
                          route.id === "belo" ? (
                            <div className="route-unavailable-msg">
                              <span>
                                {route.unavailableReason?.includes("inconsistencia")
                                  ? route.unavailableReason
                                  : !result.asOf.trm
                                    ? "SIN FUENTE: falta TRM oficial"
                                    : "SIN FUENTE: Belo no respondió"}
                                {" · "}
                              </span>
                              <button
                                type="button"
                                className="btn-link route-retry-link"
                                disabled={loading}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  onRetryPrices();
                                }}
                              >
                                Reintentar
                              </button>
                            </div>
                          ) : (
                            <div className="cite">{route.unavailableReason ?? "Sin cotización"}</div>
                          )
                        ) : (
                          detailNotes.length > 0 && (
                            <details className="inline-details">
                              <summary>Ver {detailNotes.length} notas</summary>
                              <ul className="notes-mini-list">
                                {detailNotes.map((n) => (
                                  <li key={n}>{n}</li>
                                ))}
                              </ul>
                            </details>
                          )
                        )}
                      </label>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {result.expediente && (
            <section className="domain-block" aria-labelledby="sec-exp">
              <details
                className="checklist-details"
                open={checklistOpen}
                onToggle={(e) => setChecklistOpen((e.currentTarget as HTMLDetailsElement).open)}
              >
                <summary className="checklist-summary">
                  <span className="checklist-summary-title" id="sec-exp">
                    Expediente previo al pago
                  </span>
                  <span className="checklist-summary-count">
                    {okLabel} · {pendingLabel}
                  </span>
                </summary>

                <div className="checklist-groups">
                  {groupedPending.map((group) => (
                    <div key={group.title} className="checklist-group">
                      <h3 className="checklist-group-title">{group.title}</h3>
                      <ul className="checklist">{group.items.map(renderChecklistItem)}</ul>
                    </div>
                  ))}

                  {okItems.length > 0 && (
                    <details className="checklist-ok-details">
                      <summary>{okLabel}</summary>
                      <ul className="checklist">{okItems.map(renderChecklistItem)}</ul>
                    </details>
                  )}
                </div>
              </details>
            </section>
          )}
        </div>

        <aside className="preflight-aside" aria-label="Resumen de decisión">
          <div className="aside-card">
            <div className="aside-head">
              <span className="aside-title">Resumen</span>
            </div>

            <div className="aside-metric">
              <span className="muted">ISD estimado</span>
              <strong className="aside-metric-val amount">
                {!isBlocked && result.isd?.totalIsdUsd !== null && result.isd?.totalIsdUsd !== undefined
                  ? formatUsd(result.isd.totalIsdUsd)
                  : "—"}
              </strong>
            </div>

            <div className="aside-metric">
              <span className="muted">Ruta elegida</span>
              <strong className="aside-route-name">
                {isBlocked
                  ? "No comparadas"
                  : activeRoute
                    ? ROUTE_SHORT_LABEL[activeRoute.id]
                    : "Elige una ruta"}
              </strong>
              {!isBlocked && activeRoute && activeRoute.totalUsd !== null && (
                <span className="aside-route-total amount">
                  Total {formatUsd(activeRoute.totalUsd)}
                </span>
              )}
              {!isBlocked && activeRoute && !activeRouteIsEligible && (
                <span className="route-illustrative-warn">
                  Ruta ilustrativa: no usar para pagar
                </span>
              )}
            </div>

            {!isBlocked && activeRoute?.providerReceives && (
              <div className="aside-metric">
                <span className="muted">Proveedor recibe</span>
                <strong className="amount">
                  {activeRoute.providerReceives.currency === "COP"
                    ? formatCop(activeRoute.providerReceives.amount)
                    : formatUsd(activeRoute.providerReceives.amount)}
                </strong>
                {activeRoute.providerReceives.currency === "COP" && (
                  <span className="route-cop-equiv">
                    {activeRoute.providerReceivesUsd?.asOf ? (
                      <>
                        ≈ <span className="amount">{formatUsd(activeRoute.providerReceivesUsd.amount)}</span> a TRM{" "}
                        <span className="amount">
                          {formatNumberEs(activeRoute.providerReceivesUsd.trmRate, 2)}
                        </span>{" "}
                        ({formatDateOnlyEs(activeRoute.providerReceivesUsd.asOf)})
                      </>
                    ) : (
                      "SIN FUENTE: no comparo en USD"
                    )}
                  </span>
                )}
                {activeRoute.providerReceivesUsd?.asOf &&
                  (activeRoute.providerReceivesUsd.shortfallUsd ?? 0) > 0 && (
                    <span className="route-shortfall-warn">
                      No cubre la factura: faltan ≈{" "}
                      <span className="amount">
                        {formatUsd(activeRoute.providerReceivesUsd.shortfallUsd)}
                      </span>
                    </span>
                  )}
              </div>
            )}

            <div className="aside-actions">
              {isBlocked ? (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={onBackToReview}
                >
                  Volver a revisar datos
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-full"
                    disabled={!canContinue}
                    onClick={onContinueToDecision}
                  >
                    Continuar a decisión
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-full"
                    disabled={loading}
                    onClick={onBackToReview}
                  >
                    Volver a revisar datos
                  </button>
                </>
              )}
            </div>

            {!canContinue && !isBlocked && (
              <p className="cite-small">
                {result.status !== "READY"
                  ? "Confirma las subpartidas pendientes para continuar."
                  : activeRouteIsRefOnly
                    ? "Belo / COLt es solo referencia (pago a S.A.S. no confirmado). Elige otra ruta."
                    : !expedienteReady
                      ? "Corrige los ítems faltantes del expediente."
                      : "Elige una ruta disponible."}
              </p>
            )}
          </div>
        </aside>
      </div>

      <div className={`sticky-mobile-bar ${isBlocked ? "is-single" : ""}`}>
        {isBlocked ? (
          <button type="button" className="btn btn-primary btn-full" onClick={onBackToReview}>
            Corregir factura
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={onBackToReview}
            >
              Editar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canContinue}
              onClick={onContinueToDecision}
            >
              Continuar a decisión
            </button>
          </>
        )}
      </div>
    </section>
  );
}
