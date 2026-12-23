import React, { useCallback, useEffect, useRef, useState } from "react";
import { renderGrid, syncCanvasBackingBuffer } from "../canvas/renderGrid";
import {
  createCenteredViewport,
  getViewportCenter,
  type ViewportState,
} from "../game/viewport";
import { PATTERN_IDS, PATTERNS, type PatternId } from "../game/patterns";
import { useCanvasInteraction } from "../hooks/useCanvasInteraction";
import { useSimulation } from "../hooks/useSimulation";
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  type LifeCanvasTranslations,
  type Locale,
} from "../i18n/translations";
import styles from "./InfiniteLifeCanvas.module.css";

interface InfiniteLifeCanvasProps {
  width?: number;
  height?: number;
  initialFps?: number;
  locale?: Locale;
  defaultLocale?: Locale;
  onLocaleChange?: (locale: Locale) => void;
  showLanguageSwitcher?: boolean;
  translations?: Partial<LifeCanvasTranslations>;
}

export const InfiniteLifeCanvas: React.FC<InfiniteLifeCanvasProps> = ({
  width = 900,
  height = 560,
  initialFps = 12,
  locale,
  defaultLocale = "de",
  onLocaleChange,
  showLanguageSwitcher = true,
  translations,
}) => {
  const [internalLocale, setInternalLocale] = useState<Locale>(defaultLocale);
  const activeLocale = locale ?? internalLocale;

  const handleLocaleChange = (nextLocale: Locale) => {
    if (locale === undefined) {
      setInternalLocale(nextLocale);
    }
    onLocaleChange?.(nextLocale);
  };

  const t: LifeCanvasTranslations = {
    ...TRANSLATIONS[activeLocale],
    ...translations,
  };
  const {
    cells: aliveCells,
    generation,
    isRunning,
    fps,
    toggleRunning,
    step: advanceGeneration,
    setCell,
    toggleCell,
    insertPattern,
    randomize,
    clear: handleClear,
    setFps,
  } = useSimulation({ initialFps });
  const [viewport, setViewport] = useState<ViewportState>(() =>
    createCenteredViewport(width, height),
  );
  const [selectedPatternId, setSelectedPatternId] =
    useState<PatternId>("glider");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const canvasHandlers = useCanvasInteraction({
    canvasRef,
    width,
    height,
    viewport,
    aliveCells,
    setViewport,
    setCell,
    toggleCell,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    syncCanvasBackingBuffer(
      canvas,
      width,
      height,
      window.devicePixelRatio || 1,
    );
  }, [width, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderGrid({ ctx, width, height, viewport, aliveCells });
  }, [aliveCells, viewport, width, height]);

  const handleInsertPattern = () => {
    const centerWorld = getViewportCenter(viewport, width, height);
    const pattern = PATTERNS[selectedPatternId].cells;
    insertPattern(pattern, centerWorld);
  };

  const handleRandomize = useCallback(() => {
    const center = getViewportCenter(viewport, width, height);
    randomize({ center });
  }, [viewport, width, height, randomize]);

  // Keep shortcut callbacks in a ref so pan/zoom never re-registers the global listener
  const shortcutRef = useRef({
    isRunning,
    toggleRunning,
    advanceGeneration,
    handleClear,
    handleRandomize,
  });

  useEffect(() => {
    shortcutRef.current = {
      isRunning,
      toggleRunning,
      advanceGeneration,
      handleClear,
      handleRandomize,
    };
  }, [
    isRunning,
    toggleRunning,
    advanceGeneration,
    handleClear,
    handleRandomize,
  ]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLButtonElement && event.code === "Space")
      ) {
        return;
      }

      const actions = shortcutRef.current;
      if (event.code === "Space") {
        event.preventDefault();
        actions.toggleRunning();
      } else if (
        event.key === "ArrowRight" ||
        event.key === "n" ||
        event.key === "N"
      ) {
        if (!actions.isRunning) {
          event.preventDefault();
          actions.advanceGeneration();
        }
      } else if (event.key === "c" || event.key === "C") {
        event.preventDefault();
        actions.handleClear();
      } else if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        actions.handleRandomize();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className={styles.wrapper} style={{ maxWidth: width }}>
      <div className={styles.toolbar}>
        <div className={`${styles.toolbarRow} ${styles.toolbarRowTop}`}>
          <div className={styles.btnGroup}>
            <button
              type="button"
              onClick={toggleRunning}
              className={`${styles.btn} ${isRunning ? styles.btnRunning : styles.btnPrimary}`}
            >
              {isRunning ? t.pause : t.start}
            </button>
            <button
              type="button"
              onClick={advanceGeneration}
              disabled={isRunning}
              className={styles.btn}
            >
              {t.step}
            </button>
            <button
              type="button"
              onClick={handleRandomize}
              className={styles.btn}
            >
              {t.random}
            </button>
            <button type="button" onClick={handleClear} className={styles.btn}>
              {t.clear}
            </button>
          </div>

          {showLanguageSwitcher && (
            <div
              className={styles.langSwitch}
              role="group"
              aria-label={t.languageLabel}
            >
              {SUPPORTED_LOCALES.map((loc) => {
                const isActive = activeLocale === loc.code;
                return (
                  <button
                    key={loc.code}
                    type="button"
                    onClick={() => handleLocaleChange(loc.code)}
                    aria-pressed={isActive}
                    title={loc.name}
                    className={`${styles.langBtn} ${isActive ? styles.langBtnActive : ""}`}
                  >
                    {loc.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className={styles.toolbarRow}>
          <div className={styles.patternGroup}>
            <select
              value={selectedPatternId}
              onChange={(e) =>
                setSelectedPatternId(e.target.value as PatternId)
              }
              aria-label={t.patternSelectLabel}
              className={styles.select}
            >
              {PATTERN_IDS.map((id) => (
                <option key={id} value={id}>
                  {t.patterns[id]}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleInsertPattern}
              className={`${styles.btn} ${styles.patternInsertBtn}`}
            >
              {t.insertPattern}
            </button>
          </div>

          <label className={styles.speedControl}>
            <span>{t.speed}</span>
            <input
              type="range"
              min={1}
              max={60}
              value={fps}
              onChange={(e) => setFps(Number(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.speedValue}>{fps} FPS</span>
          </label>

          <div className={styles.stats}>
            <span className={styles.statItem}>
              {t.generation}:
              <span className={`${styles.statValue} ${styles.statValueGen}`}>
                {generation}
              </span>
            </span>
            <span className={styles.statItem}>
              {t.cells}:
              <span className={`${styles.statValue} ${styles.statValueCells}`}>
                {aliveCells.size}
              </span>
            </span>
            <span className={styles.statItem}>
              {t.zoom}:
              <span className={`${styles.statValue} ${styles.statValueZoom}`}>
                {viewport.cellSize.toFixed(1)}px
              </span>
            </span>
          </div>
        </div>
      </div>

      <canvas ref={canvasRef} {...canvasHandlers} className={styles.canvas} />

      <p className={styles.hint}>{t.hint}</p>
    </div>
  );
};
