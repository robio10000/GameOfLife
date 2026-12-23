import type React from "react";
import styles from "./GameOfLife.module.css";

export interface SimulationStatsProps {
  readonly generation: number;
  readonly aliveCount: number;
  readonly cellSize: number;
  readonly labels: {
    readonly generation: string;
    readonly cells: string;
    readonly zoom: string;
  };
}

export const SimulationStats: React.FC<SimulationStatsProps> = ({
  generation,
  aliveCount,
  cellSize,
  labels,
}) => {
  return (
    <div className={styles.stats}>
      <span className={styles.statItem}>
        {labels.generation}:
        <span className={`${styles.statValue} ${styles.statValueGen}`}>
          {generation}
        </span>
      </span>
      <span className={styles.statItem}>
        {labels.cells}:
        <span className={`${styles.statValue} ${styles.statValueCells}`}>
          {aliveCount}
        </span>
      </span>
      <span className={styles.statItem}>
        {labels.zoom}:
        <span className={`${styles.statValue} ${styles.statValueZoom}`}>
          {cellSize.toFixed(1)}px
        </span>
      </span>
    </div>
  );
};
