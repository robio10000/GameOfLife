import type React from "react";
import { PATTERN_IDS, type PatternId } from "../game/patterns";
import styles from "./GameOfLife.module.css";

export interface PatternPickerProps {
  readonly selectedPatternId: PatternId;
  readonly onSelectPattern: (patternId: PatternId) => void;
  readonly onInsertPattern: () => void;
  readonly selectLabel: string;
  readonly insertLabel: string;
  readonly patternNames: Record<PatternId, string>;
}

export const PatternPicker: React.FC<PatternPickerProps> = ({
  selectedPatternId,
  onSelectPattern,
  onInsertPattern,
  selectLabel,
  insertLabel,
  patternNames,
}) => {
  return (
    <div className={styles.patternGroup}>
      <select
        value={selectedPatternId}
        onChange={(e) => onSelectPattern(e.target.value as PatternId)}
        aria-label={selectLabel}
        className={styles.select}
      >
        {PATTERN_IDS.map((id) => (
          <option key={id} value={id}>
            {patternNames[id]}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={onInsertPattern}
        className={`${styles.btn} ${styles.patternInsertBtn}`}
      >
        {insertLabel}
      </button>
    </div>
  );
};
