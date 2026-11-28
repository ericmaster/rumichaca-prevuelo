import { useEffect, useState } from "react";
import { formatCop, formatSec, formatUsd, secondsAgo, shortHash } from "../format";
import type {
  AnalyzeResponse,
  AnalyzedLine,
  DecideResponse,
  DemoCaseItem,
  RouteId,
  RouteQuote,
} from "../types";

const ROUTE_SHORT_NAME: Record<RouteId, string> = {
  wire: "Transferencia bancaria",
  fintech: "Fintech (SIMULADA)",
  belo: "Belo / COLt",
};

function pickCheapestRoute(routes: RouteQuote[]): RouteId | null {
  const available = routes.filter((r) => !r.unavailable && r.costBeforeIsdUsd !== null);
  if (available.length === 0) return null;
  available.sort((a, b) => (a.costBeforeIsdUsd ?? Infinity) - (b.costBeforeIsdUsd ?? Infinity));
  return available[0].id;
}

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

export function PreflightPage() {
  const [cases, setCases] = useState<DemoCaseItem[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [exemption, setExemption] = useState(false);
  const [confirmations, setConfirmations] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<RouteId | null>(null);
  const [deciding, setDeciding] = useState(false);
  const [decision, setDecision] = useState<DecideResponse | null>(null);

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
    };
  }, []);

  async function runAnalysis(opts: {
    invoiceText: string;
    nextExemption: boolean;
    nextConfirmations: Record<number, string>;
    caseId?: string | null;
  }) {
    const trimmed = opts.invoiceText.trim();
    if (!trimmed) {
      setErrorBanner("Pega una factura o elige un caso demo antes de analizar.");
      return;
    }

    setLoading(true);
    setErrorBanner(null);
    setDecision(null);

    const confPayload: Record<string, string> = {};
    for (const [idx, hs] of Object.entries(opts.nextConfirmations)) {
      if (hs) confPayload[idx] = hs;
    }

    const demoParam = new URLSearchParams(window.location.search).get("demo");
    const endpoint = demoParam === "1" ? "/api/analyze?demo=1" : "/api/analyze";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...(opts.caseId ? { caseId: opts.caseId } : { text: trimmed }),
          exemption: opts.nextExemption,
          ...(Object.keys(confPayload).length > 0 ? { confirmations: confPayload } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setSelectedRoute(null);
        setErrorBanner(typeof data?.error === "string" ? data.error : `Error HTTP ${res.status}`);
        return;
      }
      const analyzed = data as AnalyzeResponse;
      setResult(analyzed);
      setSelectedRoute(pickCheapestRoute(analyzed.routes));
      if (analyzed.status === "BLOCKED" || analyzed.status === "EXTRACTION_FAILED") {
        setErrorBanner(
          analyzed.blockedReasons.join(" · ") ||
            analyzed.reason ||
            "La factura quedó bloqueada por validación.",
        );
      }
    } catch (err) {
      setResult(null);
      setSelectedRoute(null);
      setErrorBanner(err instanceof Error ? err.message : "Error de red al analizar la factura");
    } finally {
      setLoading(false);
    }
  }

  function handleSelectDemo(item: DemoCaseItem) {
    const cleanConf: Record<number, string> = {};
    setActiveCaseId(item.id);
    setText(item.text);
    setConfirmations(cleanConf);
    void runAnalysis({
      invoiceText: item.text,
      nextExemption: exemption,
      nextConfirmations: cleanConf,
      caseId: item.id,
    });
  }

  function handleConfirmHs(lineIndex: number, hs: string) {
    const nextConf = { ...confirmations, [lineIndex]: hs };
    setConfirmations(nextConf);
    void runAnalysis({
      invoiceText: text,
      nextExemption: exemption,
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
        nextConfirmations: confirmations,
        caseId: activeCaseId,
      });
    }
  }

  async function handleDecide() {
    if (!result || !selectedRoute) return;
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
            isdUsd: result.isd?.totalIsdUsd ?? null,
            status: result.status,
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

  const cheapestId = result ? pickCheapestRoute(result.routes) : null;
  const activeRouteObj = result?.routes.find((r) => r.id === selectedRoute) ?? null;
  const canDecide =
    Boolean(result) &&
    result?.status === "READY" &&
    Boolean(activeRouteObj) &&
    !activeRouteObj?.unavailable &&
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
        <div className="btn-row">
          {cases.map((item) => (
            <button
              key={item.id}
              type="button"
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
          onChange={(e) => {
            setText(e.target.value);
            setActiveCaseId(null);
            setConfirmations({});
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
                nextConfirmations: confirmations,
                caseId: activeCaseId,
              })
            }
          >
            Analizar
          </button>

          <label className="toggle">
            <input
              type="checkbox"
              checked={exemption}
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
              <thead>
                <tr>
                  <th>Descripción</th>
                  <th>Valor</th>
                  <th>Código HS</th>
                  <th>Estado</th>
                  <th>ISD</th>
                </tr>
              </thead>
              <tbody>
                {result.lines.map((line) => {
                  const lineCalc = result.isd?.perLine.find((p) => p.index === line.index);
                  return (
                    <tr key={line.index}>
                      <td>{line.description}</td>
                      <td>{formatUsd(line.valueUsd)}</td>
                      <td>{line.hs ?? "—"}</td>
                      <td>
                        <strong>{lineStatusLabel(line)}</strong>
                        <span className="cite">{line.source}</span>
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
                                onClick={() => handleConfirmHs(line.index, prop.hs)}
                              >
                                {pIdx === 0 ? `Confirmar HS ${prop.hs}` : `Usar ${prop.hs}`}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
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
                {exemption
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
              <thead>
                <tr>
                  <th>Ruta</th>
                  <th>Total en USD</th>
                  <th>ISD</th>
                  <th>Proveedor recibe</th>
                  <th>Nota</th>
                </tr>
              </thead>
              <tbody>
                {result.routes.map((route) => {
                  const isSelected = selectedRoute === route.id;
                  const isCheapest = cheapestId === route.id;
                  const beloAge = secondsAgo(result.asOf.belo?.asOf);
                  return (
                    <tr
                      key={route.id}
                      className={`route-row ${route.unavailable ? "unavailable" : ""}`}
                      aria-selected={isSelected}
                      onClick={() => {
                        if (!route.unavailable) setSelectedRoute(route.id);
                      }}
                    >
                      <td>
                        <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", cursor: route.unavailable ? "not-allowed" : "pointer" }}>
                          <input
                            type="radio"
                            name="route"
                            checked={isSelected}
                            disabled={Boolean(route.unavailable)}
                            onChange={() => setSelectedRoute(route.id)}
                          />
                          <span>{route.label}</span>
                        </label>
                        {route.simulated && <span className="badge badge-sim">SIMULADA</span>}{" "}
                        {isCheapest && <span className="badge badge-best">Menor costo</span>}
                      </td>
                      <td>
                        {route.unavailable
                          ? "sin cotización"
                          : route.totalUsd !== null
                            ? formatUsd(route.totalUsd)
                            : route.costBeforeIsdUsd !== null
                              ? `Comisión ${formatUsd(route.costBeforeIsdUsd)} + ISD pendiente`
                              : "—"}
                      </td>
                      <td>{route.isdUsd !== null ? formatUsd(route.isdUsd) : "SIN FUENTE"}</td>
                      <td>
                        {route.providerReceives
                          ? route.providerReceives.currency === "COP"
                            ? formatCop(route.providerReceives.amount)
                            : formatUsd(route.providerReceives.amount)
                          : "—"}
                      </td>
                      <td>
                        {route.unavailable ? (
                          <span>{route.unavailableReason ?? "sin cotización"}</span>
                        ) : route.id === "belo" ? (
                          <span>
                            {result.asOf.belo?.stale
                              ? `precio en caché (stale, hace ${beloAge ?? "?"}s)`
                              : `precio en vivo hace ${beloAge ?? 0}s`}
                            {route.notes[0] ? ` · ${route.notes[0]}` : ""}
                          </span>
                        ) : (
                          <span>{route.notes[0] ?? route.timeNote}</span>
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
                <span aria-label={item.state}>{stateGlyph(item.state)}</span>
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
