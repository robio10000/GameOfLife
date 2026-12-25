import type React from "react";
import styles from "./GameOfLife.module.css";

export interface SimulationToolbarProps {
  readonly isRunning: boolean;
  readonly hasAliveCells: boolean;
  readonly onToggleRunning: () => void;
  readonly onStep: () => void;
  readonly onRandomize: () => void;
  readonly onClear: () => void;
  readonly onResetView?: () => void;
  readonly labels: {
    readonly start: string;
    readonly pause: string;
    readonly step: string;
    readonly random: string;
    readonly clear: string;
    readonly resetView?: string;
  };
}

export const SimulationToolbar: React.FC<SimulationToolbarProps> = ({
  isRunning,
  hasAliveCells,
  onToggleRunning,
  onStep,
  onRandomize,
  onClear,
  onResetView,
  labels,
}) => {
  return (
    <div className={styles.btnGroup}>
      <button
        type="button"
        onClick={onToggleRunning}
        disabled={!isRunning && !hasAliveCells}
        className={`${styles.btn} ${isRunning ? styles.btnRunning : styles.btnPrimary}`}
      >
        {isRunning ? labels.pause : labels.start}
      </button>
      <button
        type="button"
        onClick={onStep}
        disabled={isRunning || !hasAliveCells}
        className={styles.btn}
      >
        {labels.step}
      </button>
      <button type="button" onClick={onRandomize} className={styles.btn}>
        {labels.random}
      </button>
      <button type="button" onClick={onClear} className={styles.btn}>
        {labels.clear}
      </button>
      {onResetView && labels.resetView && (
        <button type="button" onClick={onResetView} className={styles.btn}>
          {labels.resetView}
        </button>
      )}
    </div>
  );
};
