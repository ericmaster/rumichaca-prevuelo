import { useEffect, useRef, useState } from "react";
import { formatCop, formatPct, formatSec, formatUsd, secondsAgo, shortHash } from "../format";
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
  fintech: "Fintech internacional (SIMULADA)",
  belo: "Belo / COLt (cotización de referencia)",
};

function lineStatusLabel(line: AnalyzedLine): string {
  if (line.status === "LISTADA") return `LISTADA ${formatPct(line.ratePct)}`.trim();
  if (line.status === "NO_LISTADA") return "NO LISTADA 5\u00A0%";
  if (line.status === "PROPUESTA") return "PROPUESTA — confirma";
  if (line.status === "CONFLICTO") return "CONFLICTO";
  return "SIN FUENTE: no calculo";
}

export function DevTextMode() {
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
      if (seq === reqSeqRef.current) setLoading(false);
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
          analysisSummary: { inputHash: result.inputHash },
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

  const activeRouteObj = result?.routes.find((r) => r.id === selectedRoute) ?? null;
  const canDecide =
    Boolean(result) &&
    result?.status === "READY" &&
    Boolean(result?.expediente?.ready) &&
    Boolean(activeRouteObj) &&
    !activeRouteObj?.unavailable &&
    !activeRouteObj?.referenceOnly &&
    activeRouteObj?.id !== "belo" &&
    ackNoMoney &&
    !loading &&
    !deciding;

  return (
    <section className="step-section">
      <div className="section-head-row">
        <div>
          <h1>Rumichaca — Modo texto (dev)</h1>
          <p className="subtitle">Modo oculto de pruebas (`?dev=texto`).</p>
        </div>
        <a href="/" className="btn btn-secondary btn-sm">
          Volver al flujo por pasos
        </a>
      </div>

      <div className="btn-row">
        {cases.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn btn-sm ${activeCaseId === item.id ? "btn-primary" : "btn-secondary"}`}
            disabled={loading}
            onClick={() => {
              setActiveCaseId(item.id);
              setText(item.text);
              setConfirmations({});
              setResult(null);
              setSelectedRoute(null);
              setDecision(null);
              setAckNoMoney(false);
              void runAnalysis({
                invoiceText: item.text,
                nextExemption: exemption,
                nextMotivo: motivo,
                nextConfirmations: {},
                caseId: item.id,
              });
            }}
          >
            {item.title}
          </button>
        ))}
      </div>

      <div className="field">
        <label htmlFor="dev-invoice-text">Texto de factura</label>
        <textarea
          id="dev-invoice-text"
          rows={6}
          value={text}
          disabled={loading}
          onChange={(e) => {
            setText(e.target.value);
            setActiveCaseId(null);
            setConfirmations({});
            setResult(null);
          }}
        />
      </div>

      <div className="controls">
        <button
          type="button"
          className="btn btn-primary"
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
          {loading ? "Leyendo…" : "Analizar"}
        </button>

        <label className="exemption-toggle">
          <span>Motivo</span>
          <select value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoEnvio | "")}>
            <option value="">Sin especificar</option>
            <option value="importacion">Importación</option>
            <option value="anticipo">Anticipo</option>
            <option value="otro">Otro</option>
          </select>
        </label>

        <label className="exemption-toggle">
          <input type="checkbox" checked={exemption} onChange={(e) => setExemption(e.target.checked)} />
          <span>Aplicar exención $1.446</span>
        </label>
      </div>

      {errorBanner && <div className="banner-block" role="alert">{errorBanner}</div>}

      {result && (
        <div className="domain-block">
          <p className="muted">
            Estado: <strong>{result.status}</strong> · {formatSec(result.latencyMs.total)} · ISD:{" "}
            <span className="mono">
              {result.isd?.totalIsdUsd !== null && result.isd?.totalIsdUsd !== undefined
                ? formatUsd(result.isd.totalIsdUsd)
                : "SIN FUENTE"}
            </span>
          </p>
          {result.lines.map((l) => (
            <div key={l.index} className="cite">
              {l.index + 1}. {l.description} — {lineStatusLabel(l)} ({l.hs ?? "—"})
            </div>
          ))}
          {result.routes.map((r) => (
            <label key={r.id} className="route-radio-label">
              <input
                type="radio"
                name="dev-route"
                checked={selectedRoute === r.id}
                disabled={Boolean(r.unavailable)}
                onChange={() => setSelectedRoute(r.id)}
              />
              <span>
                {r.label} — {formatUsd(r.totalUsd)} (
                {r.providerReceives
                  ? r.providerReceives.currency === "COP"
                    ? formatCop(r.providerReceives.amount)
                    : formatUsd(r.providerReceives.amount)
                  : "—"}
                )
              </span>
              {r.id === "belo" && (
                <span className="muted"> hace {secondsAgo(result.asOf.belo?.asOf) ?? 0}s</span>
              )}
            </label>
          ))}
          <label className="ack-checkbox">
            <input type="checkbox" checked={ackNoMoney} onChange={(e) => setAckNoMoney(e.target.checked)} />
            <span>Entiendo que esto no mueve dinero</span>
          </label>
          <button type="button" className="btn btn-primary" disabled={!canDecide} onClick={() => void handleDecide()}>
            Decido yo: usar {selectedRoute ? ROUTE_SHORT_NAME[selectedRoute] : "ruta"}
          </button>
          {decision && (
            <div className="banner-ok">Decisión registrada · hash {shortHash(decision.hash)}</div>
          )}
        </div>
      )}
    </section>
  );
}
