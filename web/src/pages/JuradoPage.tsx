import { useEffect, useState } from "react";
import { formatMs, formatUsd, formatUtc5Date, shortHash } from "../format";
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
  const [verifyErr, setVerifyErr] = useState<string | null>(null);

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
      let runId: string | undefined;
      let httpErrorCount = 0;

      for (const c of list) {
        try {
          const res = await fetch("/api/arena/run-one", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: c.id, ...(runId ? { runId } : {}) }),
          });
          if (!res.ok) {
            httpErrorCount++;
            const errJson = await res.json().catch(() => ({}));
            const failItem: ArenaCaseRunResult = {
              id: c.id,
              kind: c.kind,
              pass: false,
              trapAccepted: false,
              httpError: true,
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
            if (item.runId && !runId) runId = item.runId;
            collected.push(item);
          }
        } catch (err) {
          httpErrorCount++;
          collected.push({
            id: c.id,
            kind: c.kind,
            pass: false,
            trapAccepted: false,
            httpError: true,
            gotStatus: "EXTRACTION_FAILED",
            gotTotalIsdUsd: null,
            reasonIfFail: err instanceof Error ? err.message : "Error de red",
            latencyMs: 0,
            model: "default",
          });
        }
        setArenaResults([...collected]);
      }

      if (httpErrorCount > 0 || !runId || collected.length !== list.length) {
        setArenaErr(
          `Corrida incompleta (${httpErrorCount} error(es) HTTP/red): no se registró como titular.`,
        );
        return;
      }

      const recRes = await fetch("/api/arena/record", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ runId }),
      });

      if (!recRes.ok) {
        const recErr = await recRes.json().catch(() => ({}));
        setArenaErr(
          typeof recErr?.error === "string"
            ? recErr.error
            : `No se pudo registrar la corrida (HTTP ${recRes.status})`,
        );
        return;
      }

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
    setVerifyErr(null);
    try {
      const res = await fetch("/api/audit/verify");
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        setVerifyRes(null);
        setVerifyErr(
          typeof errJson?.error === "string" ? errJson.error : `Error HTTP ${res.status}`,
        );
        return;
      }
      setVerifyRes((await res.json()) as AuditVerifyResponse);
    } catch (err) {
      setVerifyRes(null);
      setVerifyErr(err instanceof Error ? err.message : "Error de red al verificar la cadena");
    } finally {
      setVerifyLoading(false);
    }
  }

  const latest = data?.arena.latest ?? null;
  const setMismatch = Boolean(latest && data && latest.setHash !== data.arena.setHash);
  const blindLatest = data?.blind?.latest ?? null;
  const blindMismatch = Boolean(
    blindLatest?.rootHash && data?.blind?.rootHash && blindLatest.rootHash !== data.blind.rootHash,
  );
  const liveNormalsOk = arenaResults.filter((r) => !r.httpError && r.kind === "normal" && r.pass).length;
  const liveNormalsTotal = arenaResults.filter((r) => !r.httpError && r.kind === "normal").length;
  const liveTrapsAccepted = arenaResults.filter(
    (r) => !r.httpError && r.kind === "trap" && r.trapAccepted,
  ).length;
  const liveTrapsTotal = arenaResults.filter((r) => !r.httpError && r.kind === "trap").length;
  const liveHttpErrors = arenaResults.filter((r) => r.httpError).length;

  const beloError = data?.prices.belo.error ?? null;
  const beloIs429 = Boolean(beloError && beloError.includes("429"));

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
      {latest && (
        <p className="muted" style={{ marginTop: "-0.5rem", marginBottom: "1rem" }}>
          origen: {latest.source} · modelo {latest.model} · set {shortHash(latest.setHash)}
        </p>
      )}
      {setMismatch && (
        <div className="banner-error" role="alert">
          ⚠ Set desactualizado: el titular corresponde a un setHash distinto al actual.
        </div>
      )}

      <section aria-labelledby="sec-arena">
        <h2 id="sec-arena">Arena ({data?.arena.casesTotal ?? 20} casos)</h2>
        <p className="muted" style={{ marginBottom: "0.75rem" }}>
          Nota: gold calculado con el mismo core; las trampas miden bloqueo.
        </p>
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
              {liveHttpErrors > 0 ? ` · ${liveHttpErrors} error(es) HTTP` : ""}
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
              <caption className="sr-only">Resultados por caso de la arena de evaluación</caption>
              <thead>
                <tr>
                  <th scope="col">Caso</th>
                  <th scope="col">Resultado</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Latencia</th>
                </tr>
              </thead>
              <tbody>
                {arenaResults.map((r) => {
                  const meta = arenaCases.find((c) => c.id === r.id);
                  return (
                    <tr key={r.id}>
                      <td data-label="Caso">{meta ? meta.title : r.id}</td>
                      <td data-label="Resultado">
                        <span className={`badge ${r.pass ? "badge-best" : "badge-bad"}`}>
                          {r.httpError ? "ERROR" : r.pass ? "✓" : "✗"}
                        </span>
                        {r.reasonIfFail && <span className="cite">{r.reasonIfFail}</span>}
                      </td>
                      <td data-label="Estado">{r.httpError ? "HTTP_ERROR" : r.gotStatus}</td>
                      <td data-label="Latencia">{formatMs(r.latencyMs)}</td>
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
            {data.prices.belo.asOf
              ? formatUtc5Date(data.prices.belo.asOf)
              : beloIs429
                ? "429, reintentando"
                : beloError
                  ? `error (${beloError})`
                  : "sin cotización"}
            {data.prices.belo.stale
              ? beloIs429
                ? " (stale · 429, reintentando)"
                : " (stale)"
              : ""}{" "}
            · TRM diaria:{" "}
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
              <caption className="sr-only">Matriz de componentes reales y simulados</caption>
              <thead>
                <tr>
                  <th scope="col">Componente</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Detalle</th>
                </tr>
              </thead>
              <tbody>
                {data.realVsSimulated.map((row) => (
                  <tr key={row.component}>
                    <td data-label="Componente">{row.component}</td>
                    <td data-label="Estado">
                      <strong>{row.status}</strong>
                    </td>
                    <td data-label="Detalle">{row.detail}</td>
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
        {verifyErr && (
          <div className="banner-error" role="alert">
            {verifyErr}
          </div>
        )}
        {verifyRes && (
          <div className={verifyRes.ok ? "banner-ok" : "banner-error"} role="status">
            {verifyRes.ok
              ? `Cadena íntegra (${verifyRes.count} decisiones) · último hash ${shortHash(verifyRes.lastHash)}`
              : `Cadena rota en ${verifyRes.brokenAt ?? "?"}: ${verifyRes.reason ?? "hash inválido"}`}
            {!verifyRes.dbAvailable && " (sin D1 configurado)"}
          </div>
        )}
      </section>

      <section aria-labelledby="sec-blind">
        <h2 id="sec-blind">Set ciego ({data?.blind?.caseCount ?? 10} facturas)</h2>
        {!blindLatest ? (
          <p className="headline" style={{ marginBottom: "0.4rem" }}>
            NO MEDIDO
          </p>
        ) : blindMismatch ? (
          <div className="banner-error" role="alert">
            ⚠ Set desactualizado: la corrida registrada corresponde a un hash raíz distinto al actual.
          </div>
        ) : (
          <>
            <p className="headline" style={{ marginBottom: "0.4rem" }}>
              {blindLatest.ok}/{blindLatest.total} correctas · {formatUtc5Date(blindLatest.ranAt)}
            </p>
            <p className="muted" style={{ marginBottom: "0.5rem" }}>
              p50 {formatMs(blindLatest.p50Ms)} · p95 {formatMs(blindLatest.p95Ms)} · modelo{" "}
              {blindLatest.model} · bloqueadas {blindLatest.blocked} · errores {blindLatest.errors} ·
              origen {blindLatest.source}
            </p>
          </>
        )}
        <p className="muted">
          Hash raíz SHA-256 (publicado en el repo (<code>blind/ROOT.sha256</code>) antes de correrlo):
        </p>
        <p className="hash-mono">{data?.blind?.rootHash ?? "—"}</p>
      </section>

      <footer className="foot">
        Set arena SHA-256: {data?.arena.setHash ?? "—"} · Versión: {data?.version ?? "0.1.0"}
        {data?.commit ? ` · Commit: ${data.commit}` : ""}
      </footer>
    </>
  );
}
