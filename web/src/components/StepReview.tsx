import { useEffect, useRef, useState } from "react";
import { formatDateOnlyEs, formatNumberEs, formatUsd } from "../format";
import type { ExtractedInvoice, ExtractedInvoiceLine, MotivoEnvio, PreviewDoc } from "../types";

function parseInputNumber(raw: string): number | undefined {
  const cleaned = raw.trim().replace(/\s+/g, "");
  if (!cleaned) return undefined;
  let normalized = cleaned;
  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");
  if (hasComma && hasDot) {
    normalized =
      cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (hasComma) {
    normalized = cleaned.replace(",", ".");
  }
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function FormattedNumberInput({
  id,
  value,
  decimals,
  autoDecimals,
  ariaLabel,
  disabled,
  fallbackOnEmpty,
  onChangeValue,
}: {
  id: string;
  value: number | undefined;
  decimals: number;
  autoDecimals?: boolean;
  ariaLabel?: string;
  disabled: boolean;
  fallbackOnEmpty?: number;
  onChangeValue: (next: number | undefined) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const displayValue = editing
    ? draft
    : value !== undefined && Number.isFinite(value)
      ? formatNumberEs(
          value,
          autoDecimals ? (Number.isInteger(value) ? 0 : Math.min(2, decimals)) : decimals,
        )
      : "";

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      className="amount num-input"
      value={displayValue}
      disabled={disabled}
      onFocus={() => {
        setEditing(true);
        setDraft(value !== undefined && Number.isFinite(value) ? String(value) : "");
      }}
      onChange={(e) => {
        const nextRaw = e.target.value;
        setDraft(nextRaw);
        const parsed = parseInputNumber(nextRaw);
        if (nextRaw.trim() === "") {
          onChangeValue(fallbackOnEmpty);
        } else if (parsed !== undefined) {
          onChangeValue(parsed);
        }
      }}
      onBlur={() => setEditing(false)}
    />
  );
}

function FormattedDateInput({
  id,
  value,
  disabled,
  onChange,
}: {
  id: string;
  value: string;
  disabled: boolean;
  onChange: (next: string) => void;
}) {
  const [editing, setEditing] = useState(false);

  const displayValue = editing ? value : value.trim() ? formatDateOnlyEs(value) : "";

  return (
    <input
      id={id}
      type="text"
      maxLength={30}
      value={displayValue}
      placeholder="YYYY-MM-DD"
      disabled={disabled}
      onFocus={() => setEditing(true)}
      onChange={(e) => onChange(e.target.value)}
      onBlur={() => setEditing(false)}
    />
  );
}

interface StepReviewProps {
  invoice: ExtractedInvoice;
  preview: PreviewDoc;
  extractionMethod: "pdf-text" | "vision" | "generated";
  userEdited: boolean;
  motivo: MotivoEnvio | "";
  loading: boolean;
  error: string | null;
  onChangeInvoice: (next: ExtractedInvoice) => void;
  onChangeMotivo: (next: MotivoEnvio | "") => void;
  onBack: () => void;
  onSubmit: () => void;
}

function AutosizeTextarea({
  value,
  ariaLabel,
  disabled,
  onChange,
}: {
  value: string;
  ariaLabel: string;
  disabled: boolean;
  onChange: (next: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(40, Math.min(el.scrollHeight, 120))}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      className="autosize-textarea"
      aria-label={ariaLabel}
      maxLength={200}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function StepReview({
  invoice,
  preview,
  extractionMethod,
  userEdited,
  motivo,
  loading,
  error,
  onChangeInvoice,
  onChangeMotivo,
  onBack,
  onSubmit,
}: StepReviewProps) {
  const linesSum =
    Math.round(
      invoice.lines.reduce((sum, l) => sum + (Number.isFinite(l.valueUsd) ? l.valueUsd : 0), 0) * 100,
    ) / 100;
  const declaredTotal = invoice.totalUsd ?? 0;
  const diff = Math.round(Math.abs(declaredTotal - linesSum) * 100) / 100;
  const sumMatches = invoice.lines.length > 0 && diff <= 0.01;

  const sourceHint =
    extractionMethod === "generated"
      ? "Generada para prueba"
      : userEdited
        ? "Editado por ti"
        : "Leído de la factura";

  function updateLine(idx: number, patch: Partial<ExtractedInvoiceLine>) {
    const nextLines = invoice.lines.map((line, i) => (i === idx ? { ...line, ...patch } : line));
    onChangeInvoice({ ...invoice, lines: nextLines });
  }

  function addLine() {
    if (invoice.lines.length >= 12) return;
    onChangeInvoice({
      ...invoice,
      lines: [
        ...invoice.lines,
        { description: "", quantity: 1, valueUsd: 0, hsDeclared: "" },
      ],
    });
  }

  function removeLine(idx: number) {
    if (invoice.lines.length <= 1) return;
    onChangeInvoice({
      ...invoice,
      lines: invoice.lines.filter((_, i) => i !== idx),
    });
  }

  return (
    <section className="step-section" aria-labelledby="review-title">
      <div className="section-head-row">
        <div>
          <h1 id="review-title">Revisar datos de la factura</h1>
          <p className="subtitle">
            Verifica los campos extraídos antes de calcular el ISD y comparar rutas.
          </p>
        </div>
      </div>

      {error && (
        <div className="banner-block" role="alert">
          {error}
        </div>
      )}

      <div className="review-grid">
        <aside className="doc-preview-panel" aria-label="Vista previa del documento">
          <div className="panel-head">
            <span className="panel-title">Documento origen</span>
            {preview.kind !== "generated" ? (
              <span className="muted">
                {preview.fileName} · {Math.max(1, Math.round(preview.sizeBytes / 1024))} KB
              </span>
            ) : (
              <span className="field-tag">Hoja simulada</span>
            )}
          </div>

          {preview.kind === "image" && (
            <div className="preview-frame-wrap">
              <img
                src={preview.url}
                alt={`Imagen de factura ${preview.fileName}`}
                className="preview-image"
              />
            </div>
          )}

          {preview.kind === "pdf" && (
            <div className="preview-pdf-wrap">
              {preview.thumbUrl ? (
                <div className="preview-frame-wrap">
                  <img
                    src={preview.thumbUrl}
                    alt={`Primera página de ${preview.fileName}`}
                    className="preview-image"
                  />
                </div>
              ) : (
                <div className="pdf-file-card">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="8" y1="13" x2="16" y2="13" />
                    <line x1="8" y1="17" x2="13" y2="17" />
                  </svg>
                  <div className="pdf-file-meta">
                    <strong>{preview.fileName}</strong>
                    <span className="muted">
                      PDF cargado ({Math.max(1, Math.round(preview.sizeBytes / 1024))} KB)
                    </span>
                  </div>
                </div>
              )}
              <a
                href={preview.url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary btn-sm"
              >
                Abrir PDF
              </a>
            </div>
          )}

          {preview.kind === "generated" && (
            <div className="generated-sheet">
              <div className="generated-stamp">DOCUMENTO SIMULADO</div>
              <div className="generated-row">
                <span className="muted">Proveedor</span>
                <strong>{invoice.supplier.name}</strong>
                <span className="mono muted">NIT {invoice.supplier.taxId ?? "—"}</span>
              </div>
              <div className="generated-row">
                <span className="muted">Comprador</span>
                <strong>{invoice.buyer.name}</strong>
                <span className="mono muted">RUC {invoice.buyer.taxId ?? "—"}</span>
              </div>
              <div className="generated-row">
                <span className="muted">Factura Nro.</span>
                <strong className="mono">{invoice.number ?? "—"}</strong>
                <span className="muted">
                  {formatDateOnlyEs(invoice.date)} · {invoice.currency ?? "USD"}
                </span>
              </div>
              <div className="generated-lines">
                {invoice.lines.map((l, idx) => (
                  <div key={idx} className="generated-line">
                    <span>{l.description || `Línea ${idx + 1}`}</span>
                    <span className="amount">{formatUsd(l.valueUsd)}</span>
                  </div>
                ))}
              </div>
              <div className="generated-total">
                <span>Total</span>
                <span className="amount">{formatUsd(invoice.totalUsd)}</span>
              </div>
            </div>
          )}
        </aside>

        <div className="review-form-panel">
          <div className="panel-head">
            <span className="panel-title">Campos de factura</span>
            <span className="field-tag">{sourceHint}</span>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="rev-supplier-name">Proveedor (Colombia)</label>
              <input
                id="rev-supplier-name"
                type="text"
                maxLength={200}
                value={invoice.supplier.name}
                disabled={loading}
                onChange={(e) =>
                  onChangeInvoice({
                    ...invoice,
                    supplier: { ...invoice.supplier, name: e.target.value },
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="rev-supplier-taxid">NIT proveedor</label>
              <input
                id="rev-supplier-taxid"
                type="text"
                className="mono"
                maxLength={60}
                value={invoice.supplier.taxId ?? ""}
                placeholder="900.000.000-1"
                disabled={loading}
                onChange={(e) =>
                  onChangeInvoice({
                    ...invoice,
                    supplier: { ...invoice.supplier, taxId: e.target.value },
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="rev-buyer-name">Comprador (Ecuador)</label>
              <input
                id="rev-buyer-name"
                type="text"
                maxLength={200}
                value={invoice.buyer.name}
                disabled={loading}
                onChange={(e) =>
                  onChangeInvoice({
                    ...invoice,
                    buyer: { ...invoice.buyer, name: e.target.value },
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="rev-buyer-taxid">RUC comprador</label>
              <input
                id="rev-buyer-taxid"
                type="text"
                className="mono"
                maxLength={60}
                value={invoice.buyer.taxId ?? ""}
                placeholder="1790000000001"
                disabled={loading}
                onChange={(e) =>
                  onChangeInvoice({
                    ...invoice,
                    buyer: { ...invoice.buyer, taxId: e.target.value },
                  })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="rev-number">Nro. factura</label>
              <input
                id="rev-number"
                type="text"
                className="mono"
                maxLength={60}
                value={invoice.number ?? ""}
                disabled={loading}
                onChange={(e) => onChangeInvoice({ ...invoice, number: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="rev-date">Fecha</label>
              <FormattedDateInput
                id="rev-date"
                value={invoice.date ?? ""}
                disabled={loading}
                onChange={(next) => onChangeInvoice({ ...invoice, date: next })}
              />
            </div>

            <div className="field">
              <label htmlFor="rev-currency">Moneda</label>
              <input
                id="rev-currency"
                type="text"
                maxLength={12}
                value={invoice.currency ?? ""}
                placeholder="USD"
                disabled={loading}
                onChange={(e) => onChangeInvoice({ ...invoice, currency: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="rev-motivo">Motivo del envío (SRI)</label>
              <select
                id="rev-motivo"
                value={motivo}
                disabled={loading}
                onChange={(e) => onChangeMotivo(e.target.value as MotivoEnvio | "")}
              >
                <option value="">Sin especificar</option>
                <option value="importacion">Importación de bienes</option>
                <option value="anticipo">Anticipo a proveedor</option>
                <option value="otro">Otro</option>
              </select>
            </div>
          </div>

          <div className="lines-editor-head">
            <h2>
              {invoice.lines.length} {invoice.lines.length === 1 ? "línea" : "líneas"}
            </h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loading || invoice.lines.length >= 12}
              onClick={addLine}
            >
              + Agregar línea
            </button>
          </div>

          <div className="lines-editor-list">
            <div className="lines-grid lines-grid-head" aria-hidden="true">
              <span>Descripción</span>
              <span className="num">Cant.</span>
              <span className="num">Valor USD</span>
              <span className="hs-col">Subpartida HS</span>
              <span />
            </div>

            {invoice.lines.map((line, idx) => (
              <div key={idx} className="lines-grid lines-grid-row">
                <div className="lines-cell lines-cell-desc">
                  <label className="mobile-cell-label" htmlFor={`line-desc-${idx}`}>
                    Descripción
                  </label>
                  <AutosizeTextarea
                    value={line.description}
                    ariaLabel={`Descripción línea ${idx + 1}`}
                    disabled={loading}
                    onChange={(next) => updateLine(idx, { description: next })}
                  />
                </div>

                <div className="lines-cell lines-cell-qty">
                  <label className="mobile-cell-label" htmlFor={`line-qty-${idx}`}>
                    Cant.
                  </label>
                  <FormattedNumberInput
                    id={`line-qty-${idx}`}
                    value={line.quantity}
                    decimals={2}
                    autoDecimals
                    ariaLabel={`Cantidad línea ${idx + 1}`}
                    disabled={loading}
                    onChangeValue={(next) => updateLine(idx, { quantity: next })}
                  />
                </div>

                <div className="lines-cell lines-cell-val">
                  <label className="mobile-cell-label" htmlFor={`line-val-${idx}`}>
                    Valor USD
                  </label>
                  <FormattedNumberInput
                    id={`line-val-${idx}`}
                    value={Number.isFinite(line.valueUsd) ? line.valueUsd : 0}
                    decimals={2}
                    ariaLabel={`Valor USD línea ${idx + 1}`}
                    disabled={loading}
                    fallbackOnEmpty={0}
                    onChangeValue={(next) => updateLine(idx, { valueUsd: next ?? 0 })}
                  />
                </div>

                <div className="lines-cell lines-cell-hs">
                  <label className="mobile-cell-label" htmlFor={`line-hs-${idx}`}>
                    Subpartida HS
                  </label>
                  <input
                    id={`line-hs-${idx}`}
                    type="text"
                    aria-label={`Subpartida HS línea ${idx + 1}`}
                    className="mono"
                    maxLength={20}
                    placeholder="0000.00.00.00"
                    value={line.hsDeclared ?? ""}
                    disabled={loading}
                    onChange={(e) => updateLine(idx, { hsDeclared: e.target.value })}
                  />
                </div>

                <div className="lines-cell lines-cell-remove">
                  <button
                    type="button"
                    className="icon-btn-remove"
                    aria-label="Quitar línea"
                    title="Quitar línea"
                    disabled={loading || invoice.lines.length <= 1}
                    onClick={() => removeLine(idx)}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="totals-check-box">
            <div className="field total-field">
              <label htmlFor="rev-total">Total declarado USD</label>
              <FormattedNumberInput
                id="rev-total"
                value={invoice.totalUsd ?? 0}
                decimals={2}
                disabled={loading}
                fallbackOnEmpty={0}
                onChangeValue={(next) =>
                  onChangeInvoice({
                    ...invoice,
                    totalUsd: next ?? 0,
                  })
                }
              />
            </div>

            <div className="sum-compare" aria-live="polite">
              <div>
                <span className="muted">Suma de líneas:</span>{" "}
                <strong className="amount">{formatUsd(linesSum)}</strong>
              </div>
              {sumMatches ? (
                <span className="status-inline status-ok">
                  <span className="status-dot" aria-hidden="true" />
                  Cuadra con el total declarado
                </span>
              ) : (
                <span className="status-inline status-block">
                  <span className="status-dot" aria-hidden="true" />
                  No cuadra (diferencia {formatUsd(diff)}): el pre-vuelo bloqueará
                </span>
              )}
            </div>
          </div>

          <div className="step-actions sticky-mobile-actions">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={onBack}
            >
              Cambiar factura
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={loading}
              onClick={onSubmit}
            >
              {loading ? "Calculando pre-vuelo…" : "Hacer pre-vuelo"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
