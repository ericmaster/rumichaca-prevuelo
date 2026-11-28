import { useEffect, useRef, useState } from "react";
import { DevTextMode } from "../components/DevTextMode";
import { StepDecision } from "../components/StepDecision";
import { StepPreflight } from "../components/StepPreflight";
import { StepReview } from "../components/StepReview";
import { StepUpload } from "../components/StepUpload";
import { Stepper } from "../components/Stepper";
import { shortHash } from "../format";
import {
  FIXTURE_ANALYZE_RESULT,
  FIXTURE_BLOCKED_INVOICE,
  FIXTURE_BLOCKED_RESULT,
  FIXTURE_DECISION,
  FIXTURE_INVOICE,
} from "../lib/demoFixture";
import { SAMPLE_DOCS, generateRandomInvoice, type SampleDocDef } from "../lib/sampleInvoices";
import type {
  AnalyzeResponse,
  AnalyzedLine,
  DecideResponse,
  ExtractResponse,
  ExtractedInvoice,
  MotivoEnvio,
  PreviewDoc,
  RouteId,
  RouteQuote,
  StepNumber,
} from "../types";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIMES = new Set(["application/pdf", "image/jpeg", "image/png"]);

function detectMime(file: File): "application/pdf" | "image/jpeg" | "image/png" | null {
  const raw = (file.type || "").toLowerCase().split(";")[0].trim();
  if (ALLOWED_MIMES.has(raw)) {
    return raw as "application/pdf" | "image/jpeg" | "image/png";
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  return null;
}

export function isRouteEligible(route: RouteQuote): boolean {
  if (typeof route.eligibleForRecommendation === "boolean") {
    return route.eligibleForRecommendation && !route.unavailable;
  }
  return !route.unavailable && !route.referenceOnly && !route.simulated && route.id !== "belo";
}

export function pickCheapestEligibleRoute(routes: readonly RouteQuote[]): RouteId | null {
  const eligible = routes.filter((r) => isRouteEligible(r) && r.totalUsd !== null);
  if (eligible.length === 0) return null;
  const sorted = [...eligible].sort((a, b) => (a.totalUsd ?? Infinity) - (b.totalUsd ?? Infinity));
  return sorted[0].id;
}

function getInitialSearchState() {
  const params = new URLSearchParams(window.location.search);
  const devMode = params.get("dev") === "texto";
  const isLocalHost =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const isViteDev = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
  const fixtureParam = params.get("fixture");
  const fixtureMode =
    isViteDev || isLocalHost
      ? fixtureParam === "blocked"
        ? "blocked"
        : fixtureParam === "demo"
          ? "demo"
          : null
      : null;
  const rawStep = Number(params.get("step") ?? "1");
  const fixtureStep: StepNumber =
    fixtureMode && (rawStep === 2 || rawStep === 3 || rawStep === 4) ? rawStep : 2;
  return { devMode, fixtureMode, fixtureStep };
}

export function PreflightPage() {
  const init = getInitialSearchState();
  if (init.devMode) {
    return <DevTextMode />;
  }

  const [step, setStep] = useState<StepNumber>(() => (init.fixtureMode ? init.fixtureStep : 1));
  const [maxReached, setMaxReached] = useState<StepNumber>(() =>
    init.fixtureMode ? init.fixtureStep : 1,
  );

  const [uploading, setUploading] = useState(false);
  const [uploadLabel, setUploadLabel] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [invoice, setInvoice] = useState<ExtractedInvoice | null>(() =>
    init.fixtureMode === "blocked"
      ? FIXTURE_BLOCKED_INVOICE
      : init.fixtureMode === "demo"
        ? FIXTURE_INVOICE
        : null,
  );
  const [preview, setPreview] = useState<PreviewDoc | null>(() =>
    init.fixtureMode === "blocked"
      ? {
          kind: "pdf",
          url: "/samples/factura-trampa.pdf",
          fileName: "factura-trampa.pdf",
          sizeBytes: 74000,
          thumbUrl: "/samples/factura-trampa-thumb.png",
        }
      : init.fixtureMode === "demo"
        ? {
            kind: "pdf",
            url: "/samples/factura-resinas-andinas.pdf",
            fileName: "factura-resinas-andinas.pdf",
            sizeBytes: 88000,
            thumbUrl: "/samples/factura-resinas-andinas-thumb.png",
          }
        : null,
  );
  const [extractionMethod, setExtractionMethod] = useState<"pdf-text" | "vision" | "generated">(
    () => "pdf-text",
  );
  const [sourceText, setSourceText] = useState<string | undefined>(undefined);
  const [userEdited, setUserEdited] = useState(false);
  const [motivo, setMotivo] = useState<MotivoEnvio | "">(() =>
    init.fixtureMode ? "importacion" : "",
  );
  const [exemption, setExemption] = useState(false);
  const [confirmations, setConfirmations] = useState<Record<string, string>>({});

  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(() =>
    init.fixtureMode === "blocked" && init.fixtureStep >= 3
      ? FIXTURE_BLOCKED_RESULT
      : init.fixtureMode === "demo" && init.fixtureStep >= 3
        ? FIXTURE_ANALYZE_RESULT
        : null,
  );

  const [selectedRoute, setSelectedRoute] = useState<RouteId | null>(() =>
    init.fixtureMode === "demo" && init.fixtureStep >= 3
      ? pickCheapestEligibleRoute(FIXTURE_ANALYZE_RESULT.routes)
      : null,
  );
  const [ackNoMoney, setAckNoMoney] = useState(() =>
    init.fixtureMode === "demo" && init.fixtureStep === 4,
  );
  const [deciding, setDeciding] = useState(false);
  const [decideError, setDecideError] = useState<string | null>(null);
  const [decision, setDecision] = useState<DecideResponse | null>(() =>
    init.fixtureMode === "demo" && init.fixtureStep === 4 ? FIXTURE_DECISION : null,
  );

  const objectUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  function setPreviewWithCleanup(next: PreviewDoc | null, newObjectUrl?: string | null) {
    if (objectUrlRef.current && objectUrlRef.current !== newObjectUrl) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    if (newObjectUrl) {
      objectUrlRef.current = newObjectUrl;
    }
    setPreview(next);
  }

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  function goToStep(next: StepNumber) {
    setStep(next);
    setMaxReached((prev) => (next > prev ? next : prev));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleFileSelected(file: File, knownThumbUrl?: string) {
    const mime = detectMime(file);
    if (!mime) {
      setUploadError("Formato no permitido. Sube un archivo PDF, JPG o PNG.");
      return;
    }
    if (file.size === 0) {
      setUploadError("El archivo está vacío.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setUploadError("El archivo supera el límite máximo de 5 MB.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setUploading(true);
    setUploadLabel(file.name);
    setUploadError(null);
    setAnalyzeError(null);
    setDecision(null);

    try {
      const form = new FormData();
      form.append("file", file, file.name);
      const res = await fetch("/api/extract", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      const data = (await res.json()) as ExtractResponse;
      if (!res.ok || !data.ok) {
        setUploadError(
          !data.ok && data.reason ? data.reason : `No se pudo leer la factura (HTTP ${res.status}).`,
        );
        return;
      }

      const matchedThumb =
        knownThumbUrl ??
        SAMPLE_DOCS.find((s) => s.fileName === file.name && s.kind === "pdf")?.thumbUrl;
      const blobUrl = URL.createObjectURL(file);
      const nextPreview: PreviewDoc =
        mime === "application/pdf"
          ? {
              kind: "pdf",
              url: blobUrl,
              fileName: file.name,
              sizeBytes: file.size,
              ...(matchedThumb ? { thumbUrl: matchedThumb } : {}),
            }
          : { kind: "image", url: blobUrl, fileName: file.name, sizeBytes: file.size };

      setPreviewWithCleanup(nextPreview, blobUrl);
      setInvoice(data.invoice);
      setExtractionMethod(data.method);
      setSourceText(data.sourceText);
      setUserEdited(false);
      setConfirmations({});
      setResult(null);
      setSelectedRoute(null);
      setAckNoMoney(false);
      setDecision(null);
      setMaxReached(2);
      setStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setUploadError(err instanceof Error ? err.message : "Error de red al leer el documento.");
    } finally {
      setUploading(false);
      setUploadLabel(null);
    }
  }

  async function handleUseSample(sample: SampleDocDef) {
    if (uploading) return;
    setUploading(true);
    setUploadLabel(sample.fileName);
    setUploadError(null);
    try {
      const res = await fetch(sample.url);
      if (!res.ok) throw new Error(`No se pudo cargar la muestra (${res.status}).`);
      const blob = await res.blob();
      const file = new File([blob], sample.fileName, { type: sample.mimeType });
      await handleFileSelected(file, sample.kind === "pdf" ? sample.thumbUrl : undefined);
    } catch (err) {
      setUploading(false);
      setUploadLabel(null);
      setUploadError(err instanceof Error ? err.message : "Error cargando la factura de ejemplo.");
    }
  }

  function handleGenerateRandom() {
    const generated = generateRandomInvoice();
    setPreviewWithCleanup({ kind: "generated", label: "Factura aleatoria simulada" }, null);
    setInvoice(generated);
    setExtractionMethod("generated");
    setSourceText(undefined);
    setUserEdited(true);
    setMotivo("importacion");
    setConfirmations({});
    setResult(null);
    setSelectedRoute(null);
    setAckNoMoney(false);
    setDecision(null);
    setUploadError(null);
    setAnalyzeError(null);
    setMaxReached(2);
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function runStructuredAnalyze(opts: {
    nextInvoice: ExtractedInvoice;
    nextExemption: boolean;
    nextMotivo: MotivoEnvio | "";
    nextConfirmations: Record<string, string>;
    nextUserEdited: boolean;
    advanceStep: boolean;
    refreshPrices?: boolean;
  }) {
    if (!opts.nextInvoice.supplier.name.trim() || !opts.nextInvoice.buyer.name.trim()) {
      setAnalyzeError("Completa el nombre del proveedor y del comprador antes de continuar.");
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAnalyzing(true);
    setAnalyzeError(null);
    setDecision(null);

    const demoParam = new URLSearchParams(window.location.search).get("demo");
    const endpoint = demoParam === "1" ? "/api/analyze?demo=1" : "/api/analyze";

    const sanitizedInvoice: ExtractedInvoice = {
      ...(opts.nextInvoice.number?.trim() ? { number: opts.nextInvoice.number.trim() } : {}),
      ...(opts.nextInvoice.date?.trim() ? { date: opts.nextInvoice.date.trim() } : {}),
      ...(opts.nextInvoice.currency?.trim() ? { currency: opts.nextInvoice.currency.trim() } : {}),
      supplier: {
        name: opts.nextInvoice.supplier.name.trim(),
        ...(opts.nextInvoice.supplier.taxId?.trim()
          ? { taxId: opts.nextInvoice.supplier.taxId.trim() }
          : {}),
      },
      buyer: {
        name: opts.nextInvoice.buyer.name.trim(),
        ...(opts.nextInvoice.buyer.taxId?.trim()
          ? { taxId: opts.nextInvoice.buyer.taxId.trim() }
          : {}),
      },
      lines: opts.nextInvoice.lines.map((l) => ({
        description: l.description.trim() || "Sin descripción",
        ...(l.quantity !== undefined && Number.isFinite(l.quantity) ? { quantity: l.quantity } : {}),
        valueUsd: Number.isFinite(l.valueUsd) ? l.valueUsd : 0,
        ...(l.hsDeclared?.trim() ? { hsDeclared: l.hsDeclared.trim() } : {}),
      })),
      totalUsd: Number.isFinite(opts.nextInvoice.totalUsd) ? opts.nextInvoice.totalUsd : 0,
    };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          invoice: sanitizedInvoice,
          ...(sourceText ? { sourceText } : {}),
          userEdited: opts.nextUserEdited,
          exemption: opts.nextExemption,
          ...(opts.nextMotivo ? { motivo: opts.nextMotivo } : { motivo: null }),
          ...(Object.keys(opts.nextConfirmations).length > 0
            ? { confirmations: opts.nextConfirmations }
            : {}),
          ...(opts.refreshPrices ? { refreshPrices: true } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnalyzeError(typeof data?.error === "string" ? data.error : `Error HTTP ${res.status}`);
        return;
      }

      const analyzed = data as AnalyzeResponse;
      setResult(analyzed);
      setSelectedRoute((prev) => {
        if (analyzed.status !== "READY") return null;
        if (prev && analyzed.routes.some((r) => r.id === prev && !r.unavailable && !r.referenceOnly && r.id !== "belo")) {
          return prev;
        }
        return pickCheapestEligibleRoute(analyzed.routes);
      });
      if (opts.advanceStep) {
        setMaxReached(3);
        setStep(3);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setAnalyzeError(err instanceof Error ? err.message : "Error de red al calcular el pre-vuelo.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleDecide() {
    if (!result || !selectedRoute || selectedRoute === "belo" || !ackNoMoney) return;
    if (init.fixtureMode === "demo") {
      setDecision(FIXTURE_DECISION);
      return;
    }

    setDeciding(true);
    setDecideError(null);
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
        setDecideError(typeof data?.error === "string" ? data.error : `Error HTTP ${res.status}`);
        return;
      }
      setDecision(data as DecideResponse);
    } catch (err) {
      setDecideError(err instanceof Error ? err.message : "Error al registrar la decisión.");
    } finally {
      setDeciding(false);
    }
  }

  function handleDownloadPackage() {
    if (!result || !decision || !selectedRoute) return;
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

  function handleResetAll() {
    setPreviewWithCleanup(null, null);
    setInvoice(null);
    setSourceText(undefined);
    setUserEdited(false);
    setMotivo("");
    setExemption(false);
    setConfirmations({});
    setResult(null);
    setSelectedRoute(null);
    setAckNoMoney(false);
    setDecision(null);
    setUploadError(null);
    setAnalyzeError(null);
    setDecideError(null);
    setMaxReached(1);
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <Stepper current={step} maxReached={maxReached} onSelect={goToStep} />

      {step === 1 && (
        <StepUpload
          uploading={uploading}
          uploadLabel={uploadLabel}
          error={uploadError}
          onFileSelected={(file) => void handleFileSelected(file)}
          onUseSample={(sample) => void handleUseSample(sample)}
          onGenerateRandom={handleGenerateRandom}
        />
      )}

      {step === 2 && invoice && preview && (
        <StepReview
          invoice={invoice}
          preview={preview}
          extractionMethod={extractionMethod}
          userEdited={userEdited}
          motivo={motivo}
          loading={analyzing}
          error={analyzeError}
          onChangeInvoice={(next) => {
            setInvoice(next);
            setUserEdited(true);
            setResult(null);
          }}
          onChangeMotivo={(next) => setMotivo(next)}
          onBack={() => goToStep(1)}
          onSubmit={() =>
            void runStructuredAnalyze({
              nextInvoice: invoice,
              nextExemption: exemption,
              nextMotivo: motivo,
              nextConfirmations: confirmations,
              nextUserEdited: userEdited,
              advanceStep: true,
            })
          }
        />
      )}

      {step === 3 && result && (
        <StepPreflight
          result={result}
          exemption={exemption}
          motivo={motivo}
          selectedRoute={selectedRoute}
          loading={analyzing}
          onToggleExemption={(checked) => {
            setExemption(checked);
            if (invoice) {
              void runStructuredAnalyze({
                nextInvoice: invoice,
                nextExemption: checked,
                nextMotivo: motivo,
                nextConfirmations: confirmations,
                nextUserEdited: userEdited,
                advanceStep: false,
              });
            }
          }}
          onChangeMotivo={(next) => {
            setMotivo(next);
            if (invoice) {
              void runStructuredAnalyze({
                nextInvoice: invoice,
                nextExemption: exemption,
                nextMotivo: next,
                nextConfirmations: confirmations,
                nextUserEdited: userEdited,
                advanceStep: false,
              });
            }
          }}
          onConfirmHs={(line: AnalyzedLine, hs: string) => {
            const key = line.lineKey ?? String(line.index);
            const nextConf = { ...confirmations, [key]: hs };
            setConfirmations(nextConf);
            if (invoice) {
              void runStructuredAnalyze({
                nextInvoice: invoice,
                nextExemption: exemption,
                nextMotivo: motivo,
                nextConfirmations: nextConf,
                nextUserEdited: userEdited,
                advanceStep: false,
              });
            }
          }}
          onSelectRoute={(r) => setSelectedRoute(r)}
          onRetryPrices={() => {
            if (invoice) {
              void runStructuredAnalyze({
                nextInvoice: invoice,
                nextExemption: exemption,
                nextMotivo: motivo,
                nextConfirmations: confirmations,
                nextUserEdited: userEdited,
                advanceStep: false,
                refreshPrices: true,
              });
            }
          }}
          onBackToReview={() => goToStep(2)}
          onContinueToDecision={() => {
            if (selectedRoute && selectedRoute !== "belo") goToStep(4);
          }}
        />
      )}

      {step === 4 && result && selectedRoute && (
        <StepDecision
          result={result}
          selectedRoute={selectedRoute}
          ackNoMoney={ackNoMoney}
          deciding={deciding}
          decision={decision}
          error={decideError}
          onChangeAck={setAckNoMoney}
          onDecide={() => void handleDecide()}
          onDownloadPackage={handleDownloadPackage}
          onBackToPreflight={() => goToStep(3)}
          onResetAll={handleResetAll}
        />
      )}
    </>
  );
}
