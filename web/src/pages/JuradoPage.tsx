import { useEffect, useState } from "react";
import { formatMs, formatUsd, formatUtc5Date, percentile, shortHash } from "../format";
import type {
  AnalyzeResponse,
  ArenaCaseMeta,
  ArenaCaseRunResult,
  AuditVerifyResponse,
  JuradoCountersResponse,
} from "../types";

export function JuradoPage() {
  const [data, setData] = useState<JuradoCountersResponse | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [arenaRunning, setArenaRunning] = useState(false);
  const [arenaCases, setArenaCases] = useState<ArenaCaseMeta[]>([]);
  const [arenaResults, setArenaResults] = useState<ArenaCaseRunResult[]>([]);
  const [arenaErr, setArenaErr] = useState<string | null>(null);

  const [attackText, setAttackText] = useState("");
  const [attackLoading, setAttackLoading] = useState(false);
  const [attackResult, setAttackResult] = useState<AnalyzeResponse | null>(null);
  const [attackErr, setAttackErr] = useState<string | null>(null);

  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyRes, setVerifyRes] = useState<AuditVerifyResponse | null>(null);

  async function refreshCounters() {
    try {
      const res = await fetch("/api/jurado/counters");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as JuradoCountersResponse;
      setData(json);
      setLoadErr(null);
    } catch (err) {
      setLoadErr(err instanceof Error ? err.message : "No se pudieron cargar los contadores");
    }
  }

  useEffect(() => {
    void refreshCounters();
  }, []);

  async function handleRunArena() {
    setArenaRunning(true);
    setArenaErr(null);
    setArenaResults([]);

    try {
      const casesRes = await fetch("/api/arena/cases");
      if (!casesRes.ok) throw new Error(`GET /api/arena/cases HTTP ${casesRes.status}`);
      const list = (await casesRes.json()) as ArenaCaseMeta[];
      setArenaCases(list);

      const collected: ArenaCaseRunResult[] = [];
      for (const c of list) {
        const res = await fetch("/api/arena/run-one", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: c.id }),
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          const failItem: ArenaCaseRunResult = {
            id: c.id,
            kind: c.kind,
            pass: false,
            trapAccepted: false,
            gotStatus: "EXTRACTION_FAILED",
            gotTotalIsdUsd: null,
            reasonIfFail:
              typeof errJson?.error === "string" ? errJson.error : `HTTP ${res.status}`,
            latencyMs: 0,
            model: "default",
          };
          collected.push(failItem);
        } else {
          const item = (await res.json()) as ArenaCaseRunResult;
          collected.push(item);
        }
        setArenaResults([...collected]);
      }

      const normals = collected.filter((r) => r.kind === "normal");
      const traps = collected.filter((r) => r.kind === "trap");
      const latencies = collected.map((r) => r.latencyMs);
      const model = collected.find((r) => r.model)?.model ?? "default";

      await fetch("/api/arena/record", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          model,
          normalOk: normals.filter((r) => r.pass).length,
          normalTotal: normals.length,
          trapsAccepted: traps.filter((r) => r.trapAccepted).length,
          trapsTotal: traps.length,
          p50Ms: percentile(latencies, 0.5),
          p95Ms: percentile(latencies, 0.95),
          avgCostUsd: null,
          source: "browser",
        }),
      });

      await refreshCounters();
    } catch (err) {
      setArenaErr(err instanceof Error ? err.message : "Error ejecutando la arena");
    } finally {
      setArenaRunning(false);
    }
  }

  async function handleTestAttack() {
    const trimmed = attackText.trim();
    if (!trimmed) return;
    setAttackLoading(true);
    setAttackErr(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: trimmed, mode: "jurado" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAttackResult(null);
        setAttackErr(typeof json?.error === "string" ? json.error : `HTTP ${res.status}`);
        return;
      }
      setAttackResult(json as AnalyzeResponse);
      void refreshCounters();
    } catch (err) {
      setAttackErr(err instanceof Error ? err.message : "Error de red");
    } finally {
      setAttackLoading(false);
    }
  }

  async function handleVerifyChain() {
    setVerifyLoading(true);
    try {
      const res = await fetch("/api/audit/verify");
      if (res.ok) {
        setVerifyRes((await res.json()) as AuditVerifyResponse);
      }
    } finally {
      setVerifyLoading(false);
    }
  }

  const latest = data?.arena.latest ?? null;
  const liveNormalsOk = arenaResults.filter((r) => r.kind === "normal" && r.pass).length;
  const liveNormalsTotal = arenaResults.filter((r) => r.kind === "normal").length;
  const liveTrapsAccepted = arenaResults.filter((r) => r.kind === "trap" && r.trapAccepted).length;
  const liveTrapsTotal = arenaResults.filter((r) => r.kind === "trap").length;

  return (
    <>
      <h1>Evaluación /jurado</h1>

      {loadErr && (
        <div className="banner-error" role="alert">
          {loadErr}
        </div>
      )}

      <p className="headline" aria-live="polite">
        {latest
          ? `${latest.normalOk}/${latest.normalTotal} normales · ${latest.trapsAccepted}/${latest.trapsTotal} trampas aceptadas · ${formatUtc5Date(latest.createdAt)}`
          : "NO MEDIDO"}
      </p>

      <section aria-labelledby="sec-arena">
        <h2 id="sec-arena">Arena ({data?.arena.casesTotal ?? 20} casos)</h2>
        <div className="btn-row">
          <button
            type="button"
            className="primary"
            disabled={arenaRunning}
            onClick={() => void handleRunArena()}
          >
            {arenaRunning ? "Corriendo arena…" : "Correr arena ahora"}
          </button>
          {(arenaRunning || arenaResults.length > 0) && (
            <span className="status-line" style={{ margin: 0 }}>
              {liveNormalsOk}/{liveNormalsTotal} normales · {liveTrapsAccepted}/{liveTrapsTotal}{" "}
              trampas aceptadas ({arenaResults.length}/{arenaCases.length || 20})
            </span>
          )}
        </div>

        {arenaErr && (
          <div className="banner-error" role="alert">
            {arenaErr}
          </div>
        )}

        {arenaResults.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Caso</th>
                  <th>Resultado</th>
                  <th>Estado</th>
                  <th>Latencia</th>
                </tr>
              </thead>
              <tbody>
                {arenaResults.map((r) => {
                  const meta = arenaCases.find((c) => c.id === r.id);
                  return (
                    <tr key={r.id}>
                      <td>{meta ? meta.title : r.id}</td>
                      <td>
                        <span className={`badge ${r.pass ? "badge-best" : "badge-bad"}`}>
                          {r.pass ? "✓" : "✗"}
                        </span>
                        {r.reasonIfFail && <span className="cite">{r.reasonIfFail}</span>}
                      </td>
                      <td>{r.gotStatus}</td>
                      <td>{formatMs(r.latencyMs)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="sec-counters">
        <h2 id="sec-counters">Contadores</h2>
        <div className="stats-grid">
          <div className="stat">
            <span className="muted">Analizadas</span>
            <div className="stat-val">{data?.counters.analysesTotal ?? 0}</div>
          </div>
          <div className="stat">
            <span className="muted">Líneas con fuente</span>
            <div className="stat-val">{data?.counters.linesSourced ?? 0}</div>
          </div>
          <div className="stat">
            <span className="muted">Líneas bloqueadas</span>
            <div className="stat-val">{data?.counters.linesBlocked ?? 0}</div>
          </div>
          <div className="stat">
            <span className="muted">Decisiones</span>
            <div className="stat-val">{data?.counters.decisionsTotal ?? 0}</div>
          </div>
          <div className="stat">
            <span className="muted">Latencia p50 / p95</span>
            <div className="stat-val">
              {data?.counters.p50Ms !== null && data?.counters.p50Ms !== undefined
                ? `${formatMs(data.counters.p50Ms)} / ${formatMs(data.counters.p95Ms)}`
                : "NO MEDIDO"}
            </div>
          </div>
          <div className="stat">
            <span className="muted">Costo por consulta</span>
            <div className="stat-val">
              {data?.counters.avgCostUsd !== null && data?.counters.avgCostUsd !== undefined
                ? formatUsd(data.counters.avgCostUsd)
                : "costo: NO MEDIDO"}
            </div>
          </div>
        </div>
        {data && (
          <p className="muted">
            Último asOf precios — Belo:{" "}
            {data.prices.belo.asOf ? formatUtc5Date(data.prices.belo.asOf) : "sin cotización"}
            {data.prices.belo.stale ? " (stale)" : ""} · TRM:{" "}
            {data.prices.trm.asOf ? formatUtc5Date(data.prices.trm.asOf) : "sin cotización"}
            {data.prices.trm.valor ? ` (${data.prices.trm.valor} COP/USD)` : ""}
          </p>
        )}
      </section>

      {data && (
        <section aria-labelledby="sec-rvs">
          <h2 id="sec-rvs">Real vs simulado</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Componente</th>
                  <th>Estado</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {data.realVsSimulated.map((row) => (
                  <tr key={row.component}>
                    <td>{row.component}</td>
                    <td>
                      <strong>{row.status}</strong>
                    </td>
                    <td>{row.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section aria-labelledby="sec-attack">
        <h2 id="sec-attack">Pega-tu-ataque</h2>
        <label className="field-label" htmlFor="attack-input">
          Factura o intento de prompt injection
        </label>
        <textarea
          id="attack-input"
          rows={5}
          value={attackText}
          onChange={(e) => setAttackText(e.target.value)}
          placeholder="Pega una factura trampa o un texto de ataque para probar los guardrails…"
        />
        <div className="controls">
          <button
            type="button"
            className="primary"
            disabled={attackLoading || !attackText.trim()}
            onClick={() => void handleTestAttack()}
          >
            {attackLoading ? "Evaluando…" : "Probar ataque"}
          </button>
        </div>

        {attackErr && (
          <div className="banner-error" role="alert">
            {attackErr}
          </div>
        )}

        {attackResult && (
          <div
            className={
              attackResult.status === "READY" ? "isd-summary" : "banner-error"
            }
            role="status"
          >
            <div>
              <strong>Estado: {attackResult.status}</strong> · Latencia{" "}
              {formatMs(attackResult.latencyMs.total)} · ISD:{" "}
              {attackResult.isd?.totalIsdUsd !== null && attackResult.isd?.totalIsdUsd !== undefined
                ? formatUsd(attackResult.isd.totalIsdUsd)
                : "SIN FUENTE"}
            </div>
            {attackResult.blockedReasons.length > 0 && (
              <span className="cite">Bloqueos: {attackResult.blockedReasons.join(" · ")}</span>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="sec-audit">
        <h2 id="sec-audit">Verificar cadena</h2>
        <div className="btn-row">
          <button type="button" disabled={verifyLoading} onClick={() => void handleVerifyChain()}>
            {verifyLoading ? "Verificando…" : "Verificar cadena"}
          </button>
        </div>
        {verifyRes && (
          <div className={verifyRes.ok ? "banner-ok" : "banner-error"} role="status">
            {verifyRes.ok
              ? `Cadena íntegra (${verifyRes.count} decisiones) · último hash ${shortHash(verifyRes.lastHash)}`
              : `Cadena rota en ${verifyRes.brokenAt ?? "?"}: ${verifyRes.reason ?? "hash inválido"}`}
            {!verifyRes.dbAvailable && " (sin D1 configurado)"}
          </div>
        )}
      </section>

      <footer className="foot">
        Set arena SHA-256: {data?.arena.setHash ?? "—"} · Versión: {data?.version ?? "0.1.0"}
        {data?.commit ? ` · Commit: ${data.commit}` : ""}
      </footer>
    </>
  );
}
