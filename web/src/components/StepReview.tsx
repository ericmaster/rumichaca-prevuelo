import { formatUsd } from "../format";
import type { ExtractedInvoice, ExtractedInvoiceLine, MotivoEnvio, PreviewDoc } from "../types";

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
  const linesSum = Math.round(
    invoice.lines.reduce((sum, l) => sum + (Number.isFinite(l.valueUsd) ? l.valueUsd : 0), 0) * 100,
  ) / 100;
  const declaredTotal = invoice.totalUsd ?? 0;
  const diff = Math.round(Math.abs(declaredTotal - linesSum) * 100) / 100;
  const sumMatches = invoice.lines.length > 0 && diff <= 0.01;

  const sourceHint =
    extractionMethod === "generated"
      ? "datos generados (SIMULADA)"
      : userEdited
        ? "editado por ti"
        : "leído de la factura";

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
            Verifica los campos extraídos antes de calcular el ISD y comparar rutas.{" "}
            <span className="chip chip-sim">{sourceHint}</span>
          </p>
        </div>
        {extractionMethod === "generated" && (
          <span className="badge badge-sim">SIMULADA</span>
        )}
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
              <span className="muted mono">
                {preview.fileName} · {Math.max(1, Math.round(preview.sizeBytes / 1024))} KB
              </span>
            ) : (
              <span className="badge badge-sim">Hoja simulada</span>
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
                <embed
                  src={`${preview.url}#toolbar=0&navpanes=0&view=FitH`}
                  type="application/pdf"
                  className="preview-pdf"
                  title={`Vista previa PDF ${preview.fileName}`}
                />
              )}
              <a
                href={preview.url}
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost btn-sm"
              >
                Abrir PDF en pestaña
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
                <span className="mono muted">
                  {invoice.date ?? "—"} · {invoice.currency ?? "USD"}
                </span>
              </div>
              <div className="generated-lines">
                {invoice.lines.map((l, idx) => (
                  <div key={idx} className="generated-line">
                    <span>{l.description || `Línea ${idx + 1}`}</span>
                    <span className="mono">{formatUsd(l.valueUsd)}</span>
                  </div>
                ))}
              </div>
              <div className="generated-total">
                <span>Total</span>
                <span className="mono">{formatUsd(invoice.totalUsd)}</span>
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
              <input
                id="rev-date"
                type="text"
                className="mono"
                maxLength={30}
                value={invoice.date ?? ""}
                placeholder="YYYY-MM-DD"
                disabled={loading}
                onChange={(e) => onChangeInvoice({ ...invoice, date: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="rev-currency">Moneda</label>
              <input
                id="rev-currency"
                type="text"
                className="mono"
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
                <option value="importacion">Importación</option>
                <option value="anticipo">Anticipo</option>
                <option value="otro">Otro</option>
              </select>
            </div>
          </div>

          <div className="lines-editor-head">
            <h2>Líneas de la factura ({invoice.lines.length}/12)</h2>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={loading || invoice.lines.length >= 12}
              onClick={addLine}
            >
              + Agregar línea
            </button>
          </div>

          <div className="table-wrap">
            <table className="edit-lines-table">
              <thead>
                <tr>
                  <th scope="col">Descripción</th>
                  <th scope="col" className="num">Cant.</th>
                  <th scope="col" className="num">Valor USD</th>
                  <th scope="col">Subpartida HS (10 dígitos)</th>
                  <th scope="col" className="num">Acción</th>
                </tr>
              </thead>
              <tbody>
                {invoice.lines.map((line, idx) => (
                  <tr key={idx}>
                    <td data-label="Descripción">
                      <input
                        type="text"
                        aria-label={`Descripción línea ${idx + 1}`}
                        maxLength={200}
                        value={line.description}
                        disabled={loading}
                        onChange={(e) => updateLine(idx, { description: e.target.value })}
                      />
                    </td>
                    <td data-label="Cant." className="num">
                      <input
                        type="number"
                        aria-label={`Cantidad línea ${idx + 1}`}
                        className="mono num-input"
                        min={0}
                        step="any"
                        value={line.quantity ?? ""}
                        disabled={loading}
                        onChange={(e) =>
                          updateLine(idx, {
                            quantity: e.target.value === "" ? undefined : Number(e.target.value),
                          })
                        }
                      />
                    </td>
                    <td data-label="Valor USD" className="num">
                      <input
                        type="number"
                        aria-label={`Valor USD línea ${idx + 1}`}
                        className="mono num-input"
                        min={0}
                        step="0.01"
                        value={Number.isFinite(line.valueUsd) ? line.valueUsd : 0}
                        disabled={loading}
                        onChange={(e) =>
                          updateLine(idx, {
                            valueUsd: e.target.value === "" ? 0 : Number(e.target.value),
                          })
                        }
                      />
                    </td>
                    <td data-label="Subpartida HS">
                      <input
                        type="text"
                        aria-label={`Subpartida HS línea ${idx + 1}`}
                        className="mono"
                        maxLength={20}
                        placeholder="Ej. 3902.10.00.00"
                        value={line.hsDeclared ?? ""}
                        disabled={loading}
                        onChange={(e) => updateLine(idx, { hsDeclared: e.target.value })}
                      />
                    </td>
                    <td data-label="Acción" className="num">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={loading || invoice.lines.length <= 1}
                        onClick={() => removeLine(idx)}
                      >
                        Quitar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="totals-check-box">
            <div className="field total-field">
              <label htmlFor="rev-total">Total declarado USD</label>
              <input
                id="rev-total"
                type="number"
                className="mono num-input"
                min={0}
                step="0.01"
                value={invoice.totalUsd ?? 0}
                disabled={loading}
                onChange={(e) =>
                  onChangeInvoice({
                    ...invoice,
                    totalUsd: e.target.value === "" ? 0 : Number(e.target.value),
                  })
                }
              />
            </div>

            <div className="sum-compare" aria-live="polite">
              <div>
                <span className="muted">Suma de líneas:</span>{" "}
                <strong className="mono">{formatUsd(linesSum)}</strong>
              </div>
              {sumMatches ? (
                <span className="chip chip-ok">Cuadra con el total declarado</span>
              ) : (
                <span className="chip chip-block">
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
