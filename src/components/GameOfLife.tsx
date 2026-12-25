import type React from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { RenderGridTheme } from "../canvas/renderGrid";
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
  readonly theme?: Partial<RenderGridTheme>;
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
  theme,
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
    step,
    setCell,
    toggleCell,
    insertPattern,
    randomize,
    clear,
    setFps,
  } = useSimulation({ initialFps });

  const hintId = useId();
  const [statusAnnouncement, setStatusAnnouncement] = useState("");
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

  const handleToggleRunning = useCallback(() => {
    if (!isRunning && aliveCells.size === 0) return;
    setStatusAnnouncement(isRunning ? t.statusPaused : t.statusRunning);
    toggleRunning();
  }, [
    aliveCells.size,
    isRunning,
    t.statusPaused,
    t.statusRunning,
    toggleRunning,
  ]);

  const handleStep = useCallback(() => {
    if (aliveCells.size === 0) return;
    step();
    setStatusAnnouncement(t.statusStepped);
  }, [aliveCells.size, step, t.statusStepped]);

  const handleInsertPattern = () => {
    const centerWorld = getViewportCenter(
      viewport,
      canvasSize.width,
      canvasSize.height,
    );
    const pattern = PATTERNS[selectedPatternId].cells;
    insertPattern(pattern, centerWorld);
    setStatusAnnouncement(
      `${t.statusPatternInserted}: ${t.patterns[selectedPatternId]}.`,
    );
  };

  const handleRandomize = useCallback(() => {
    const center = getViewportCenter(
      viewport,
      canvasSize.width,
      canvasSize.height,
    );
    randomize({ center });
    setStatusAnnouncement(t.statusRandomized);
  }, [
    viewport,
    canvasSize.width,
    canvasSize.height,
    randomize,
    t.statusRandomized,
  ]);

  const handleClear = useCallback(() => {
    clear();
    setStatusAnnouncement(t.statusCleared);
  }, [clear, t.statusCleared]);

  const handleResetView = useCallback(() => {
    setViewport(createCenteredViewport(canvasSize.width, canvasSize.height));
    setStatusAnnouncement(t.statusViewReset);
  }, [canvasSize.width, canvasSize.height, t.statusViewReset]);

  useKeyboardShortcuts({
    mode: keyboardShortcuts,
    containerRef: wrapperRef,
    isRunning,
    onToggleRunning: handleToggleRunning,
    onStep: handleStep,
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
      <div
        className={styles.toolbar}
        role="toolbar"
        aria-label={t.controlsLabel}
      >
        <div className={`${styles.toolbarRow} ${styles.toolbarRowTop}`}>
          <SimulationToolbar
            isRunning={isRunning}
            hasAliveCells={aliveCells.size > 0}
            onToggleRunning={handleToggleRunning}
            onStep={handleStep}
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
              aria-valuetext={`${fps} FPS`}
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
        ariaLabel={t.canvasLabel}
        ariaDescribedBy={hintId}
        theme={theme}
        themeKey={className}
      />

      <p id={hintId} className={styles.hint}>
        {t.hint}
      </p>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className={styles.srOnly}
      >
        {statusAnnouncement}
      </div>
    </div>
  );
};
