import { useEffect, useRef, useState } from "react";
import { formatCop, formatSec, formatUsd, secondsAgo, shortHash } from "../format";
import type {
  AnalyzeResponse,
  AnalyzedLine,
  DecideResponse,
  DemoCaseItem,
  MotivoEnvio,
  RouteId,
} from "../types";

const ROUTE_SHORT_NAME: Record<RouteId, string> = {
  wire: "Transferencia bancaria",
  fintech: "Fintech (SIMULADA)",
  belo: "Belo / COLt",
};

function lineStatusLabel(line: AnalyzedLine): string {
  if (line.status === "LISTADA") return `LISTADA ${line.ratePct ?? ""}%`.trim();
  if (line.status === "NO_LISTADA") return "NO LISTADA 5%";
  if (line.status === "PROPUESTA") return "PROPUESTA — confirma";
  if (line.status === "CONFLICTO") return "CONFLICTO";
  return "SIN FUENTE: no calculo";
}

function stateGlyph(state: "OK" | "WARN" | "MISSING"): string {
  if (state === "OK") return "✓";
  if (state === "WARN") return "⚠";
  return "✗";
}

function stateLabel(state: "OK" | "WARN" | "MISSING"): string {
  if (state === "OK") return "Completo";
  if (state === "WARN") return "Advertencia o pendiente";
  return "Faltante crítico";
}

export function PreflightPage() {
  const [cases, setCases] = useState<DemoCaseItem[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [exemption, setExemption] = useState(false);
  const [motivo, setMotivo] = useState<MotivoEnvio | "">("");
  const [confirmations, setConfirmations] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<RouteId | null>(null);
  const [ackNoMoney, setAckNoMoney] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const [decision, setDecision] = useState<DecideResponse | null>(null);

  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/cases")
      .then((r) => (r.ok ? r.json() : []))
      .then((data: DemoCaseItem[]) => {
        if (alive && Array.isArray(data)) setCases(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
      abortRef.current?.abort();
    };
  }, []);

  async function runAnalysis(opts: {
    invoiceText: string;
    nextExemption: boolean;
    nextMotivo: MotivoEnvio | "";
    nextConfirmations: Record<string, string>;
    caseId?: string | null;
  }) {
    const trimmed = opts.invoiceText.trim();
    if (!trimmed) {
      setErrorBanner("Pega una factura o elige un caso demo antes de analizar.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++reqSeqRef.current;

    setLoading(true);
    setErrorBanner(null);
    setDecision(null);

    const confPayload: Record<string, string> = {};
    for (const [k, hs] of Object.entries(opts.nextConfirmations)) {
      if (hs) confPayload[k] = hs;
    }

    const demoParam = new URLSearchParams(window.location.search).get("demo");
    const endpoint = demoParam === "1" ? "/api/analyze?demo=1" : "/api/analyze";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          ...(opts.caseId ? { caseId: opts.caseId } : { text: trimmed }),
          exemption: opts.nextExemption,
          ...(opts.nextMotivo ? { motivo: opts.nextMotivo } : { motivo: null }),
          ...(Object.keys(confPayload).length > 0 ? { confirmations: confPayload } : {}),
        }),
      });
      const data = await res.json();
      if (seq !== reqSeqRef.current) return;

      if (!res.ok) {
        setResult(null);
        setSelectedRoute(null);
        setErrorBanner(typeof data?.error === "string" ? data.error : `Error HTTP ${res.status}`);
        return;
      }
      const analyzed = data as AnalyzeResponse;
      setResult(analyzed);
      setSelectedRoute(null);
      if (analyzed.status === "BLOCKED" || analyzed.status === "EXTRACTION_FAILED") {
        setErrorBanner(
          analyzed.blockedReasons.join(" · ") ||
            analyzed.reason ||
            "La factura quedó bloqueada por validación.",
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (seq !== reqSeqRef.current) return;
      setResult(null);
      setSelectedRoute(null);
      setErrorBanner(err instanceof Error ? err.message : "Error de red al analizar la factura");
    } finally {
      if (seq === reqSeqRef.current) {
        setLoading(false);
      }
    }
  }

  function handleSelectDemo(item: DemoCaseItem) {
    const cleanConf: Record<string, string> = {};
    setActiveCaseId(item.id);
    setText(item.text);
    setConfirmations(cleanConf);
    setResult(null);
    setSelectedRoute(null);
    setDecision(null);
    setAckNoMoney(false);
    void runAnalysis({
      invoiceText: item.text,
      nextExemption: exemption,
      nextMotivo: motivo,
      nextConfirmations: cleanConf,
      caseId: item.id,
    });
  }

  function handleConfirmHs(line: AnalyzedLine, hs: string) {
    const key = line.lineKey ?? String(line.index);
    const nextConf = { ...confirmations, [key]: hs };
    setConfirmations(nextConf);
    void runAnalysis({
      invoiceText: text,
      nextExemption: exemption,
      nextMotivo: motivo,
      nextConfirmations: nextConf,
      caseId: activeCaseId,
    });
  }

  function handleToggleExemption(checked: boolean) {
    setExemption(checked);
    if (result && text.trim()) {
      void runAnalysis({
        invoiceText: text,
        nextExemption: checked,
        nextMotivo: motivo,
        nextConfirmations: confirmations,
        caseId: activeCaseId,
      });
    }
  }

  function handleChangeMotivo(nextMotivo: MotivoEnvio | "") {
    setMotivo(nextMotivo);
    if (result && text.trim()) {
      void runAnalysis({
        invoiceText: text,
        nextExemption: exemption,
        nextMotivo,
        nextConfirmations: confirmations,
        caseId: activeCaseId,
      });
    }
  }

  async function handleDecide() {
    if (!result || !selectedRoute || !ackNoMoney) return;
    setDeciding(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/decide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          route: selectedRoute,
          analysisSummary: {
            inputHash: result.inputHash,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(typeof data?.error === "string" ? data.error : `Error HTTP ${res.status}`);
        return;
      }
      setDecision(data as DecideResponse);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Error al registrar la decisión");
    } finally {
      setDeciding(false);
    }
  }

  function handleDownloadPackage() {
    if (!result || !decision) return;
    const chosen = result.routes.find((r) => r.id === selectedRoute) ?? null;
    const bundle = {
      generatedAt: new Date().toISOString(),
      inputHash: result.inputHash,
      invoice: result.extraction,
      lines: result.lines,
      isd: result.isd,
      routes: result.routes,
      selectedRoute: chosen,
      expediente: result.expediente,
      decision,
      asOf: result.asOf,
      disclaimers: result.disclaimers,
    };
    const blob = new Blob([`${JSON.stringify(bundle, null, 2)}\n`], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rumichaca-expediente-${shortHash(decision.hash).replace("…", "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeRouteObj = result?.routes.find((r) => r.id === selectedRoute) ?? null;
  const expedienteReady = Boolean(result?.expediente?.ready);
  const canDecide =
    Boolean(result) &&
    result?.status === "READY" &&
    expedienteReady &&
    Boolean(activeRouteObj) &&
    !activeRouteObj?.unavailable &&
    ackNoMoney &&
    !loading &&
    !deciding;

  const isdDiffVs5 =
    result?.isd && result.isd.totalIsdUsd !== null
      ? Math.round((result.isd.worstCase5pctUsd - result.isd.totalIsdUsd) * 100) / 100
      : null;

  return (
    <>
      <h1>Rumichaca</h1>
      <p className="subtitle">
        Pre-vuelo de pagos Ecuador → Colombia. El modelo lee, el código decide.
      </p>

      <section aria-label="Entrada de factura">
        <div className="btn-row cases-row">
          {cases.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.title}
              className={activeCaseId === item.id ? "active-case" : undefined}
              onClick={() => handleSelectDemo(item)}
              disabled={loading}
            >
              {item.title}
            </button>
          ))}
        </div>

        <label className="field-label" htmlFor="invoice-text">
          o pega tu factura
        </label>
        <textarea
          id="invoice-text"
          rows={7}
          value={text}
          disabled={loading}
          onChange={(e) => {
            abortRef.current?.abort();
            reqSeqRef.current++;
            setText(e.target.value);
            setActiveCaseId(null);
            setConfirmations({});
            setResult(null);
            setSelectedRoute(null);
            setDecision(null);
            setAckNoMoney(false);
            setErrorBanner(null);
          }}
          placeholder="Pega aquí el texto de tu factura comercial en USD…"
        />

        <div className="controls">
          <button
            type="button"
            className="primary"
            disabled={loading}
            onClick={() =>
              void runAnalysis({
                invoiceText: text,
                nextExemption: exemption,
                nextMotivo: motivo,
                nextConfirmations: confirmations,
                caseId: activeCaseId,
              })
            }
          >
            Analizar
          </button>

          <label className="toggle">
            <span>Motivo del envío (opcional)</span>
            <select
              id="motivo-select"
              value={motivo}
              disabled={loading}
              onChange={(e) => handleChangeMotivo(e.target.value as MotivoEnvio | "")}
            >
              <option value="">Sin especificar</option>
              <option value="importacion">Importación</option>
              <option value="anticipo">Anticipo</option>
              <option value="otro">Otro</option>
            </select>
          </label>

          <label className="toggle">
            <input
              type="checkbox"
              checked={exemption}
              disabled={loading}
              onChange={(e) => handleToggleExemption(e.target.checked)}
            />
            <span>Aplicar exención $1.446</span>
          </label>
        </div>
      </section>

      {loading && (
        <p className="status-line" role="status">
          Leyendo factura…
        </p>
      )}
      {!loading && result && (
        <p className="status-line" role="status">
          Listo en {formatSec(result.latencyMs.total)} · modelo {result.model}
        </p>
      )}

      {errorBanner && (
        <div className="banner-error" role="alert">
          {errorBanner}
        </div>
      )}

      {result && result.lines.length > 0 && (
        <section aria-labelledby="sec-lines">
          <h2 id="sec-lines">Líneas e ISD</h2>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Detalle de líneas de factura y cálculo de ISD</caption>
              <thead>
                <tr>
                  <th scope="col">Descripción</th>
                  <th scope="col">Valor</th>
                  <th scope="col">Código HS</th>
                  <th scope="col">Estado</th>
                  <th scope="col">ISD</th>
                </tr>
              </thead>
              <tbody>
                {result.lines.map((line) => {
                  const lineCalc = result.isd?.perLine.find((p) => p.index === line.index);
                  return (
                    <tr key={line.lineKey ?? line.index}>
                      <td data-label="Descripción">{line.description}</td>
                      <td data-label="Valor">{formatUsd(line.valueUsd)}</td>
                      <td data-label="Código HS">{line.hs ?? "—"}</td>
                      <td data-label="Estado">
                        <strong>{lineStatusLabel(line)}</strong>
                        <span className="cite">{line.source}</span>
                        {line.status === "NO_LISTADA" && (
                          <span className="cite">5% por no figurar en el listado, no por existir</span>
                        )}
                        {line.hsVerified !== undefined && (
                          <span className="cite">
                            {line.hsVerified
                              ? "Coherencia HS verificada ✓"
                              : "Coherencia HS no verificada ✗"}
                          </span>
                        )}
                        {line.status === "SIN_FUENTE" && line.reason && (
                          <span className="cite">Motivo: {line.reason}</span>
                        )}
                        {line.status === "CONFLICTO" && line.reason && (
                          <span className="cite">Motivo: {line.reason}</span>
                        )}
                        {line.status === "PROPUESTA" && line.proposals && line.proposals.length > 0 && (
                          <div className="btn-row" style={{ marginTop: "0.35rem", marginBottom: 0 }}>
                            {line.proposals.map((prop, pIdx) => (
                              <button
                                key={prop.hs}
                                type="button"
                                className="small primary"
                                title={prop.reason}
                                disabled={loading}
                                onClick={() => handleConfirmHs(line, prop.hs)}
                              >
                                {pIdx === 0 ? `Confirmar HS ${prop.hs}` : `Usar ${prop.hs}`}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td data-label="ISD">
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

          {result.isd && (
            <div className="isd-summary">
              <div>
                <strong>
                  ISD total:{" "}
                  {result.isd.totalIsdUsd !== null
                    ? formatUsd(result.isd.totalIsdUsd)
                    : `SIN FUENTE: no calculo (conocido ${formatUsd(result.isd.knownIsdUsd)}, hasta ${formatUsd(result.isd.maxIfUnresolvedUsd)})`}
                </strong>
                {isdDiffVs5 !== null && isdDiffVs5 > 0 && (
                  <span className="muted">
                    Diferencia vs. ISD 5% plano ({formatUsd(result.isd.worstCase5pctUsd)}):{" "}
                    {formatUsd(isdDiffVs5)}
                  </span>
                )}
              </div>
              <span className="muted">
                {result.isd.exemptionApplied
                  ? "Exención quincenal de $1.446 aplicada (NO VERIFICADO con contador)."
                  : "ISD calculado sin exención de $1.446/quincena (no verificado con contador)"}
              </span>
              <span className="muted">
                Fuente listado: Acuerdo MPCEI-2026-0043-A · asOf {result.isd.asOf}
              </span>
            </div>
          )}
        </section>
      )}

      {result && result.routes.length > 0 && (
        <section aria-labelledby="sec-routes">
          <h2 id="sec-routes">Comparación de rutas</h2>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Comparación de costos y recepción por ruta de pago</caption>
              <thead>
                <tr>
                  <th scope="col">Ruta</th>
                  <th scope="col">Total en USD</th>
                  <th scope="col">ISD</th>
                  <th scope="col">Proveedor recibe</th>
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
                        if (!route.unavailable) setSelectedRoute(route.id);
                      }}
                    >
                      <td data-label="Ruta">
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.4rem",
                            cursor: route.unavailable ? "not-allowed" : "pointer",
                          }}
                        >
                          <input
                            type="radio"
                            name="route"
                            checked={isSelected}
                            disabled={Boolean(route.unavailable)}
                            onChange={() => setSelectedRoute(route.id)}
                          />
                          <span>{route.label}</span>
                        </label>
                        {route.simulated && <span className="badge badge-sim">SIMULADA</span>}
                      </td>
                      <td data-label="Total en USD">
                        {route.unavailable
                          ? "sin cotización"
                          : route.totalUsd !== null
                            ? formatUsd(route.totalUsd)
                            : route.costBeforeIsdUsd !== null
                              ? `Comisión ${formatUsd(route.costBeforeIsdUsd)} + ISD pendiente`
                              : "—"}
                      </td>
                      <td data-label="ISD">{route.isdUsd !== null ? formatUsd(route.isdUsd) : "SIN FUENTE"}</td>
                      <td data-label="Proveedor recibe">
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
                              <span className="cite" style={{ marginTop: 0 }}>
                                {result.asOf.belo?.stale
                                  ? `Belo en caché (stale, hace ${beloAge ?? "?"}s)`
                                  : `Belo en vivo hace ${beloAge ?? 0}s`}{" "}
                                · TRM diaria {result.asOf.trm?.desde ?? ""}→
                                {result.asOf.trm?.hasta ?? ""}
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

      {result && result.expediente && (
        <section aria-labelledby="sec-exp">
          <h2 id="sec-exp">Expediente</h2>
          <ul className="checklist">
            {result.expediente.items.map((item) => (
              <li key={item.id}>
                <span role="img" aria-label={stateLabel(item.state)}>
                  {stateGlyph(item.state)}
                </span>
                <div>
                  <strong>
                    {item.label} {item.side !== "-" ? `(${item.side})` : ""}
                  </strong>
                  <span className="cite">{item.detail}</span>
                  <span className="cite">Fuente: {item.source}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {result && (
        <section aria-labelledby="sec-decide">
          <h2 id="sec-decide">Decisión</h2>
          <label className="toggle" style={{ marginBottom: "0.65rem" }}>
            <input
              type="checkbox"
              checked={ackNoMoney}
              disabled={loading || deciding}
              onChange={(e) => setAckNoMoney(e.target.checked)}
            />
            <span>Entiendo que esto no mueve dinero</span>
          </label>
          <div className="btn-row">
            <button
              type="button"
              className="primary"
              disabled={!canDecide}
              onClick={() => void handleDecide()}
            >
              Decido yo: usar {selectedRoute ? ROUTE_SHORT_NAME[selectedRoute] : "ruta elegida"}
            </button>
          </div>
          {!expedienteReady && (
            <p className="muted">
              Completa o corrige los ítems críticos (✗) del expediente antes de decidir.
            </p>
          )}
          {expedienteReady && !selectedRoute && (
            <p className="muted">Elige una ruta disponible en la tabla anterior para continuar.</p>
          )}
          <p className="muted">Esta aplicación nunca mueve dinero.</p>

          {decision && (
            <div className="banner-ok" role="status">
              <div>
                <strong>
                  Decisión registrada · hash {shortHash(decision.hash)} · No se movió dinero
                </strong>
              </div>
              <div className="btn-row" style={{ marginTop: "0.5rem", marginBottom: 0 }}>
                <button type="button" onClick={handleDownloadPackage}>
                  Descargar paquete (JSON)
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
