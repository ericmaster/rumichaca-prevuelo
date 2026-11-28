import type { StepNumber } from "../types";

const STEPS: ReadonlyArray<{ num: StepNumber; label: string }> = [
  { num: 1, label: "Factura" },
  { num: 2, label: "Revisar datos" },
  { num: 3, label: "Pre-vuelo" },
  { num: 4, label: "Decisión" },
];

interface StepperProps {
  current: StepNumber;
  maxReached: StepNumber;
  onSelect: (step: StepNumber) => void;
}

export function Stepper({ current, maxReached, onSelect }: StepperProps) {
  const currentMeta = STEPS.find((s) => s.num === current) ?? STEPS[0];

  return (
    <nav className="stepper" aria-label="Pasos del pre-vuelo">
      <div className="stepper-mobile" aria-live="polite">
        <span className="stepper-mobile-count mono">Paso {current} de 4</span>
        <span className="stepper-mobile-title">{currentMeta.label}</span>
      </div>
      <ol className="stepper-desktop">
        {STEPS.map((s) => {
          const isCurrent = s.num === current;
          const isDone = s.num < current;
          const canNavigate = s.num <= maxReached && s.num !== current;
          return (
            <li
              key={s.num}
              className={`stepper-item ${isCurrent ? "is-current" : ""} ${isDone ? "is-done" : ""}`}
            >
              <button
                type="button"
                className="stepper-btn"
                aria-current={isCurrent ? "step" : undefined}
                disabled={!canNavigate}
                onClick={() => {
                  if (canNavigate) onSelect(s.num);
                }}
              >
                <span className="stepper-num mono">{s.num}</span>
                <span className="stepper-label">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
