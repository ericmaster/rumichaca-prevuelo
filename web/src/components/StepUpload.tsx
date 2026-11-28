import { useRef, useState } from "react";
import { SAMPLE_DOCS, type SampleDocDef } from "../lib/sampleInvoices";

interface StepUploadProps {
  uploading: boolean;
  uploadLabel: string | null;
  error: string | null;
  onFileSelected: (file: File) => void;
  onUseSample: (sample: SampleDocDef) => void;
  onGenerateRandom: () => void;
}

export function StepUpload({
  uploading,
  uploadLabel,
  error,
  onFileSelected,
  onUseSample,
  onGenerateRandom,
}: StepUploadProps) {
  const [dragging, setDragging] = useState(false);
  const [pickedMeta, setPickedMeta] = useState<{ name: string; sizeKb: number } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function handleFile(file: File | undefined | null) {
    if (!file || uploading) return;
    setPickedMeta({ name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)) });
    onFileSelected(file);
  }

  return (
    <section className="step-section" aria-labelledby="upload-title">
      <div className="page-head">
        <h1 id="upload-title">Pre-vuelo de pago Ecuador → Colombia</h1>
        <p className="subtitle">
          Sube la factura de tu proveedor en PDF o imagen. El modelo lee los campos; el código fija el ISD con fuente oficial y arma tu expediente.
        </p>
      </div>

      <div
        className={`dropzone ${dragging ? "is-dragging" : ""} ${uploading ? "is-uploading" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const dropped = e.dataTransfer.files?.[0];
          handleFile(dropped);
        }}
      >
        <input
          ref={inputRef}
          id="invoice-file-input"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          className="sr-only"
          disabled={uploading}
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            handleFile(chosen);
            e.target.value = "";
          }}
        />

        {uploading ? (
          <div className="upload-loading" role="status" aria-live="polite">
            <div className="upload-loading-head">
              <span className="spinner-ring" aria-hidden="true" />
              <strong>Leyendo factura…</strong>
              {uploadLabel && <span className="muted">{uploadLabel}</span>}
            </div>
            <div className="skeleton-stack" aria-hidden="true">
              <div className="skeleton-line w-60" />
              <div className="skeleton-line w-90" />
              <div className="skeleton-line w-75" />
            </div>
          </div>
        ) : (
          <div className="dropzone-inner">
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="dropzone-icon"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <path d="M12 18v-6" />
              <path d="m9.5 14.5 2.5-2.5 2.5 2.5" />
            </svg>
            <div className="dropzone-title">Arrastra tu factura comercial aquí</div>
            <p className="dropzone-hint">
              PDF con texto, JPG o PNG · máximo 5 MB · solo datos ficticios o de prueba
            </p>
            {pickedMeta && (
              <p className="dropzone-file">
                Último archivo: {pickedMeta.name} ({pickedMeta.sizeKb} KB)
              </p>
            )}
            <div className="dropzone-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => inputRef.current?.click()}
              >
                Elegir archivo PDF o imagen
              </button>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="banner-block" role="alert">
          <strong>No se pudo procesar el archivo:</strong> {error}
        </div>
      )}

      <div className="samples-block">
        <div className="samples-head">
          <h2>¿No tienes una a mano? Probar con una factura de ejemplo</h2>
          <p className="muted">
            Documentos ficticios simulados (proveedores en Colombia hacia compradores en Ecuador).
          </p>
        </div>

        <div className="samples-grid">
          {SAMPLE_DOCS.map((sample) => (
            <article key={sample.id} className="sample-card">
              <div className="sample-thumb-wrap">
                <img
                  src={sample.thumbUrl}
                  alt={`Vista previa de ${sample.title}`}
                  className="sample-thumb"
                  loading="lazy"
                />
                <span className={`chip ${sample.id === "trampa-pdf" ? "chip-block" : "chip-neutral"}`}>
                  {sample.tag}
                </span>
              </div>
              <div className="sample-body">
                <h3 className="sample-title">{sample.title}</h3>
                <p className="sample-sub">{sample.subtitle}</p>
                <div className="sample-actions">
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    disabled={uploading}
                    onClick={() => onUseSample(sample)}
                  >
                    Usar esta
                  </button>
                  <a
                    href={sample.url}
                    download={sample.fileName}
                    className="btn btn-ghost btn-sm"
                  >
                    Descargar
                  </a>
                </div>
              </div>
            </article>
          ))}

          <article className="sample-card">
            <div className="sample-thumb-wrap sample-thumb-generated" aria-hidden="true">
              <svg
                viewBox="0 0 180 120"
                className="sample-generated-svg"
                fill="none"
              >
                <rect x="26" y="10" width="128" height="100" rx="6" fill="#FFFFFF" stroke="#DDD6CA" />
                <rect x="40" y="24" width="60" height="8" rx="3" fill="#1F4D3F" opacity="0.85" />
                <rect x="40" y="40" width="100" height="5" rx="2.5" fill="#DDD6CA" />
                <rect x="40" y="51" width="84" height="5" rx="2.5" fill="#DDD6CA" />
                <line x1="40" y1="66" x2="140" y2="66" stroke="#EFEAE1" />
                <rect x="40" y="74" width="64" height="5" rx="2.5" fill="#A4532B" opacity="0.55" />
                <rect x="114" y="74" width="26" height="5" rx="2.5" fill="#1C211F" opacity="0.55" />
                <rect x="40" y="86" width="54" height="5" rx="2.5" fill="#DDD6CA" />
                <rect x="114" y="86" width="26" height="5" rx="2.5" fill="#1C211F" opacity="0.55" />
              </svg>
              <span className="chip chip-ok">Generada</span>
            </div>
            <div className="sample-body">
              <h3 className="sample-title">Factura aleatoria</h3>
              <p className="sample-sub">
                Genera 2–3 líneas ficticias con subpartidas del listado oficial
              </p>
              <div className="sample-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={uploading}
                  onClick={onGenerateRandom}
                >
                  Generar aleatoria
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
