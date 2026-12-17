import React, { useCallback, useEffect, useRef, useState } from "react";
import { screenToWorld, worldToScreen } from "../game/gameFunctions";
import {
    cellKey,
    stepInfiniteGrid,
    type ViewportState,
} from "../game/infiniteGrid";
import {
    createRandomRegion,
    GLIDER_PATTERN,
    PATTERN_IDS,
    PATTERNS,
    stampPattern,
    stampPatternCentered,
    type PatternId,
} from "../game/patterns";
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

const MIN_CELL_SIZE = 4;
const MAX_CELL_SIZE = 48;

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
    const [aliveCells, setAliveCells] = useState<Set<string>>(() =>
        stampPattern(new Set<string>(), GLIDER_PATTERN, { x: 0, y: 0 }),
    );
    const [viewport, setViewport] = useState<ViewportState>(() => ({
        offsetX: -Math.floor(width / (2 * 16)),
        offsetY: -Math.floor(height / (2 * 16)),
        cellSize: 16,
    }));
    const [isRunning, setIsRunning] = useState<boolean>(false);
    const [fps, setFps] = useState<number>(initialFps);
    const [generation, setGeneration] = useState<number>(0);
    const [selectedPatternId, setSelectedPatternId] = useState<PatternId>("glider");

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const panStateRef = useRef<{
        active: boolean;
        lastClientX: number;
        lastClientY: number;
        moved: boolean;
    }>({
        active: false,
        lastClientX: 0,
        lastClientY: 0,
        moved: false,
    });

    const advanceGeneration = useCallback(() => {
        setAliveCells((prev) => stepInfiniteGrid(prev));
        setGeneration((g) => g + 1);
    }, []);

    useEffect(() => {
        if (!isRunning) return;

        const intervalMs = Math.max(16, Math.round(1000 / fps));
        const timerId = window.setInterval(advanceGeneration, intervalMs);
        return () => window.clearInterval(timerId);
    }, [isRunning, fps, advanceGeneration]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const dpr = window.devicePixelRatio || 1;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.aspectRatio = `${width} / ${height}`;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        // Background
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, width, height);

        // A subtle grid with a practical cell size
        if (viewport.cellSize >= 8) {
            ctx.strokeStyle = "#1e293b";
            ctx.lineWidth = 1;

            const startWorldX = Math.floor(viewport.offsetX);
            const endWorldX = Math.ceil(viewport.offsetX + width / viewport.cellSize);
            const startWorldY = Math.floor(viewport.offsetY);
            const endWorldY = Math.ceil(viewport.offsetY + height / viewport.cellSize);

            ctx.beginPath();
            for (let wx = startWorldX; wx <= endWorldX; wx++) {
                const { px } = worldToScreen(wx, 0, viewport);
                const snappedX = Math.round(px) + 0.5;
                ctx.moveTo(snappedX, 0);
                ctx.lineTo(snappedX, height);
            }
            for (let wy = startWorldY; wy <= endWorldY; wy++) {
                const { py } = worldToScreen(0, wy, viewport);
                const snappedY = Math.round(py) + 0.5;
                ctx.moveTo(0, snappedY);
                ctx.lineTo(width, snappedY);
            }
            ctx.stroke();
        }

        // Drawing Living Cells Using Viewport Culling
        ctx.fillStyle = "#22c55e";
        const gap = viewport.cellSize >= 6 ? 1 : 0;
        const drawSize = Math.max(1, viewport.cellSize - gap);

        for (const key of aliveCells) {
            const [xStr, yStr] = key.split(",");
            const wx = Number(xStr);
            const wy = Number(yStr);

            const { px, py } = worldToScreen(wx, wy, viewport);
            if (
                px + drawSize < 0 ||
                py + drawSize < 0 ||
                px > width ||
                py > height
            ) {
                continue;
            }

            ctx.fillRect(px, py, drawSize, drawSize);
        }
    }, [aliveCells, viewport, width, height]);

    const handleMouseDown = (event: React.MouseEvent<HTMLCanvasElement>) => {
        const isPanButton =
            event.button === 1 ||
            event.button === 2 ||
            (event.button === 0 && event.shiftKey);

        if (isPanButton) {
            event.preventDefault();
            panStateRef.current = {
                active: true,
                lastClientX: event.clientX,
                lastClientY: event.clientY,
                moved: false,
            };
            return;
        }

        if (event.button === 0) {
            panStateRef.current = {
                active: false,
                lastClientX: event.clientX,
                lastClientY: event.clientY,
                moved: false,
            };
        }
    };

    const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
        const pan = panStateRef.current;
        if (!pan.active) return;

        const dxPx = event.clientX - pan.lastClientX;
        const dyPx = event.clientY - pan.lastClientY;

        if (Math.abs(dxPx) > 1 || Math.abs(dyPx) > 1) {
            pan.moved = true;
        }

        pan.lastClientX = event.clientX;
        pan.lastClientY = event.clientY;

        setViewport((prev) => ({
            ...prev,
            offsetX: prev.offsetX - dxPx / prev.cellSize,
            offsetY: prev.offsetY - dyPx / prev.cellSize,
        }));
    };

    const handleMouseUp = (event: React.MouseEvent<HTMLCanvasElement>) => {
        const pan = panStateRef.current;
        const wasPanning = pan.active;
        const didMove = pan.moved;

        pan.active = false;
        pan.moved = false;

        if (!wasPanning && !didMove && event.button === 0 && !event.shiftKey) {
            const canvas = canvasRef.current;
            if (!canvas) return;

            const rect = canvas.getBoundingClientRect();
            const worldCoord = screenToWorld(
                event.clientX,
                event.clientY,
                rect,
                viewport,
            );
            const key = cellKey(worldCoord.x, worldCoord.y);

            setAliveCells((prev) => {
                const next = new Set(prev);
                if (next.has(key)) {
                    next.delete(key);
                } else {
                    next.add(key);
                }
                return next;
            });
        }
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const localX = event.clientX - rect.left;
            const localY = event.clientY - rect.top;

            setViewport((prev) => {
                const worldBeforeX = prev.offsetX + localX / prev.cellSize;
                const worldBeforeY = prev.offsetY + localY / prev.cellSize;

                const zoomFactor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
                const nextCellSize = Math.min(
                    MAX_CELL_SIZE,
                    Math.max(MIN_CELL_SIZE, Number((prev.cellSize * zoomFactor).toFixed(2))),
                );

                if (nextCellSize === prev.cellSize) return prev;

                return {
                    cellSize: nextCellSize,
                    offsetX: worldBeforeX - localX / nextCellSize,
                    offsetY: worldBeforeY - localY / nextCellSize,
                };
            });
        };

        canvas.addEventListener("wheel", onWheel, { passive: false });
        return () => canvas.removeEventListener("wheel", onWheel);
    }, []);

    const handleInsertPattern = () => {
        const centerWorld = {
            x: Math.floor(viewport.offsetX + width / (2 * viewport.cellSize)),
            y: Math.floor(viewport.offsetY + height / (2 * viewport.cellSize)),
        };
        const pattern = PATTERNS[selectedPatternId].cells;
        setAliveCells((prev) => stampPatternCentered(prev, pattern, centerWorld));
    };

    const handleRandomize = () => {
        setIsRunning(false);
        setGeneration(0);
        const centerX = Math.floor(viewport.offsetX + width / (2 * viewport.cellSize));
        const centerY = Math.floor(viewport.offsetY + height / (2 * viewport.cellSize));
        setAliveCells(
            createRandomRegion(centerX - 25, centerX + 25, centerY - 20, centerY + 20, 0.25),
        );
    };

    const handleClear = () => {
        setIsRunning(false);
        setGeneration(0);
        setAliveCells(new Set<string>());
    };

    return (
        <div className={styles.wrapper} style={{ maxWidth: width }}>
            <div className={styles.toolbar}>
                <div className={`${styles.toolbarRow} ${styles.toolbarRowTop}`}>
                    <div className={styles.btnGroup}>
                        <button
                            type="button"
                            onClick={() => setIsRunning((r) => !r)}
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
                        <button
                            type="button"
                            onClick={handleClear}
                            className={styles.btn}
                        >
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
                            onChange={(e) => setSelectedPatternId(e.target.value as PatternId)}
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

            <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onContextMenu={(e) => e.preventDefault()}
                className={styles.canvas}
            />

            <p className={styles.hint}>{t.hint}</p>
        </div>
    );
};