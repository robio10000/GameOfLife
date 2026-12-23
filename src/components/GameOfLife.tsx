import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PATTERNS, type PatternId } from "../game/patterns";
import {
  createCenteredViewport,
  getViewportCenter,
  resizeViewport,
  type ViewportState,
} from "../game/viewport";
import { useControllableLocale } from "../hooks/useControllableLocale";
import { useElementSize } from "../hooks/useElementSize";
import {
  useKeyboardShortcuts,
  type KeyboardShortcutsMode,
} from "../hooks/useKeyboardShortcuts";
import { MAX_FPS, MIN_FPS, useSimulation } from "../hooks/useSimulation";
import {
  TRANSLATIONS,
  type LifeCanvasTranslations,
  type Locale,
} from "../i18n/translations";
import styles from "./GameOfLife.module.css";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LifeCanvas } from "./LifeCanvas";
import { PatternPicker } from "./PatternPicker";
import { SimulationStats } from "./SimulationStats";
import { SimulationToolbar } from "./SimulationToolbar";

export interface GameOfLifeProps {
  readonly width?: number;
  readonly height?: number;
  readonly initialFps?: number;
  readonly locale?: Locale;
  readonly defaultLocale?: Locale;
  readonly onLocaleChange?: (locale: Locale) => void;
  readonly showLanguageSwitcher?: boolean;
  readonly keyboardShortcuts?: KeyboardShortcutsMode;
  readonly translations?: Partial<LifeCanvasTranslations>;
  readonly className?: string;
}

const DEFAULT_FALLBACK_WIDTH = 900;
const DEFAULT_FALLBACK_HEIGHT = 560;

export const GameOfLife: React.FC<GameOfLifeProps> = ({
  width,
  height,
  initialFps = 12,
  locale,
  defaultLocale = "de",
  onLocaleChange,
  showLanguageSwitcher = true,
  keyboardShortcuts = "focused",
  translations,
  className,
}) => {
  const { locale: activeLocale, setLocale } = useControllableLocale({
    locale,
    defaultLocale,
    onLocaleChange,
  });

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

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const initialSize = {
    width: width ?? DEFAULT_FALLBACK_WIDTH,
    height: height ?? DEFAULT_FALLBACK_HEIGHT,
  };
  const canvasSize = useElementSize(canvasContainerRef, initialSize);

  const [viewport, setViewport] = useState<ViewportState>(() =>
    createCenteredViewport(initialSize.width, initialSize.height),
  );
  const prevCanvasSizeRef = useRef(canvasSize);

  useEffect(() => {
    const prev = prevCanvasSizeRef.current;
    if (prev.width === canvasSize.width && prev.height === canvasSize.height) {
      return;
    }
    prevCanvasSizeRef.current = canvasSize;
    setViewport((current) =>
      resizeViewport(
        current,
        prev.width,
        prev.height,
        canvasSize.width,
        canvasSize.height,
      ),
    );
  }, [canvasSize]);

  const [selectedPatternId, setSelectedPatternId] =
    useState<PatternId>("glider");

  const handleInsertPattern = () => {
    const centerWorld = getViewportCenter(
      viewport,
      canvasSize.width,
      canvasSize.height,
    );
    const pattern = PATTERNS[selectedPatternId].cells;
    insertPattern(pattern, centerWorld);
  };

  const handleRandomize = useCallback(() => {
    const center = getViewportCenter(
      viewport,
      canvasSize.width,
      canvasSize.height,
    );
    randomize({ center });
  }, [viewport, canvasSize.width, canvasSize.height, randomize]);

  const handleResetView = useCallback(() => {
    setViewport(createCenteredViewport(canvasSize.width, canvasSize.height));
  }, [canvasSize.width, canvasSize.height]);

  useKeyboardShortcuts({
    mode: keyboardShortcuts,
    containerRef: wrapperRef,
    isRunning,
    onToggleRunning: toggleRunning,
    onStep: advanceGeneration,
    onClear: handleClear,
    onRandomize: handleRandomize,
  });

  const wrapperClassName = className
    ? `${styles.wrapper} ${className}`
    : styles.wrapper;

  return (
    <div
      ref={wrapperRef}
      className={wrapperClassName}
      style={width !== undefined ? { maxWidth: width } : undefined}
    >
      <div className={styles.toolbar}>
        <div className={`${styles.toolbarRow} ${styles.toolbarRowTop}`}>
          <SimulationToolbar
            isRunning={isRunning}
            onToggleRunning={toggleRunning}
            onStep={advanceGeneration}
            onRandomize={handleRandomize}
            onClear={handleClear}
            onResetView={handleResetView}
            labels={{
              start: t.start,
              pause: t.pause,
              step: t.step,
              random: t.random,
              clear: t.clear,
              resetView: t.resetView,
            }}
          />

          {showLanguageSwitcher && (
            <LanguageSwitcher
              activeLocale={activeLocale}
              onLocaleChange={setLocale}
              ariaLabel={t.languageLabel}
            />
          )}
        </div>

        <div className={styles.toolbarRow}>
          <PatternPicker
            selectedPatternId={selectedPatternId}
            onSelectPattern={setSelectedPatternId}
            onInsertPattern={handleInsertPattern}
            selectLabel={t.patternSelectLabel}
            insertLabel={t.insertPattern}
            patternNames={t.patterns}
          />

          <label className={styles.speedControl}>
            <span>{t.speed}</span>
            <input
              type="range"
              min={MIN_FPS}
              max={MAX_FPS}
              value={fps}
              onChange={(e) => setFps(Number(e.target.value))}
              className={styles.slider}
            />
            <span className={styles.speedValue}>{fps} FPS</span>
          </label>

          <SimulationStats
            generation={generation}
            aliveCount={aliveCells.size}
            cellSize={viewport.cellSize}
            labels={{
              generation: t.generation,
              cells: t.cells,
              zoom: t.zoom,
            }}
          />
        </div>
      </div>

      <LifeCanvas
        containerRef={canvasContainerRef}
        width={canvasSize.width}
        height={canvasSize.height}
        fixedHeight={height}
        viewport={viewport}
        aliveCells={aliveCells}
        setViewport={setViewport}
        setCell={setCell}
        toggleCell={toggleCell}
      />

      <p className={styles.hint}>{t.hint}</p>
    </div>
  );
};
