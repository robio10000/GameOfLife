import type React from "react";
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type RefObject,
  type SetStateAction,
} from "react";
import {
  DEFAULT_GRID_THEME,
  renderGrid,
  resolveCanvasTheme,
  syncCanvasBackingBuffer,
  type RenderGridTheme,
} from "../canvas/renderGrid";
import type { CellKey } from "../game/infiniteGrid";
import type { ViewportState } from "../game/viewport";
import { useCanvasInteraction } from "../hooks/useCanvasInteraction";
import styles from "./GameOfLife.module.css";

export interface LifeCanvasProps {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly width: number;
  readonly height: number;
  readonly fixedHeight?: number;
  readonly viewport: ViewportState;
  readonly aliveCells: ReadonlySet<CellKey>;
  readonly setViewport: Dispatch<SetStateAction<ViewportState>>;
  readonly setCell: (key: CellKey, alive: boolean) => void;
  readonly toggleCell: (key: CellKey) => void;
  readonly ariaLabel: string;
  readonly ariaDescribedBy?: string;
  readonly theme?: Partial<RenderGridTheme>;
  readonly themeKey?: string;
}

export const LifeCanvas: React.FC<LifeCanvasProps> = ({
  containerRef,
  width,
  height,
  fixedHeight,
  viewport,
  aliveCells,
  setViewport,
  setCell,
  toggleCell,
  ariaLabel,
  ariaDescribedBy,
  theme,
  themeKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dpr, setDpr] = useState<number>(() =>
    typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1,
  );

  // Re-sync backing buffer when moving between displays with different pixel densities
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    )
      return;

    const mediaQuery = window.matchMedia(`(resolution: ${dpr}dppx)`);
    const handleChange = () => {
      setDpr(window.devicePixelRatio || 1);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [dpr]);

  const { handlers: canvasHandlers, cursor } = useCanvasInteraction({
    canvasRef,
    width,
    height,
    viewport,
    aliveCells,
    setViewport,
    setCell,
    toggleCell,
  });

  const themeBackground = theme?.background;
  const themeGridLine = theme?.gridLine;
  const themeAliveCell = theme?.aliveCell;

  const cachedThemeRef = useRef<{
    initialized: boolean;
    background: string | undefined;
    gridLine: string | undefined;
    aliveCell: string | undefined;
    themeKey: string | undefined;
    resolved: RenderGridTheme;
  }>({
    initialized: false,
    background: undefined,
    gridLine: undefined,
    aliveCell: undefined,
    themeKey: undefined,
    resolved: DEFAULT_GRID_THEME,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const cache = cachedThemeRef.current;
    if (
      !cache.initialized ||
      cache.background !== themeBackground ||
      cache.gridLine !== themeGridLine ||
      cache.aliveCell !== themeAliveCell ||
      cache.themeKey !== themeKey
    ) {
      cache.resolved = resolveCanvasTheme(canvas, {
        background: themeBackground,
        gridLine: themeGridLine,
        aliveCell: themeAliveCell,
      });
      cache.background = themeBackground;
      cache.gridLine = themeGridLine;
      cache.aliveCell = themeAliveCell;
      cache.themeKey = themeKey;
      cache.initialized = true;
    }

    syncCanvasBackingBuffer(canvas, width, height, dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderGrid({
      ctx,
      width,
      height,
      viewport,
      aliveCells,
      theme: cache.resolved,
    });
  }, [
    aliveCells,
    viewport,
    width,
    height,
    dpr,
    themeBackground,
    themeGridLine,
    themeAliveCell,
    themeKey,
  ]);

  const cursorClassName =
    cursor === "grabbing"
      ? styles.canvasGrabbing
      : cursor === "grab"
        ? styles.canvasGrab
        : "";

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={ariaLabel}
      className={styles.canvasContainer}
      style={
        fixedHeight !== undefined
          ? { height: fixedHeight, aspectRatio: "auto" }
          : undefined
      }
    >
      <canvas
        ref={canvasRef}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        tabIndex={0}
        {...canvasHandlers}
        className={
          cursorClassName
            ? `${styles.canvas} ${cursorClassName}`
            : styles.canvas
        }
      />
    </div>
  );
};
