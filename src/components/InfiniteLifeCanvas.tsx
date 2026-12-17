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
    const activePointersRef = useRef<Map<number, { clientX: number; clientY: number }>>(
        new Map(),
    );
    const interactionRef = useRef<{
        mode: "idle" | "pan" | "tap-candidate" | "pinch" | "paint";
        startX: number;
        startY: number;
        lastX: number;
        lastY: number;
        moved: boolean;
        suppressTap: boolean;
        paintAlive: boolean;
        lastPaintKey: string | null;
        lastPinchDist: number | null;
        lastPinchCenterX: number | null;
        lastPinchCenterY: number | null;
    }>({
        mode: "idle",
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        moved: false,
        suppressTap: false,
        paintAlive: true,
        lastPaintKey: null,
        lastPinchDist: null,
        lastPinchCenterX: null,
        lastPinchCenterY: null,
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

    const getCanvasScale = (rect: DOMRect) => ({
        scaleX: rect.width > 0 ? width / rect.width : 1,
        scaleY: rect.height > 0 ? height / rect.height : 1,
    });

    const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        try {
            canvas.setPointerCapture(event.pointerId);
        } catch {
            // Ignore if pointer capture is unavailable
        }

        activePointersRef.current.set(event.pointerId, {
            clientX: event.clientX,
            clientY: event.clientY,
        });

        const state = interactionRef.current;

        if (activePointersRef.current.size === 2) {
            const pts = Array.from(activePointersRef.current.values());
            const dx = pts[1].clientX - pts[0].clientX;
            const dy = pts[1].clientY - pts[0].clientY;
            state.mode = "pinch";
            state.suppressTap = true;
            state.moved = true;
            state.lastPinchDist = Math.hypot(dx, dy);
            state.lastPinchCenterX = (pts[0].clientX + pts[1].clientX) / 2;
            state.lastPinchCenterY = (pts[0].clientY + pts[1].clientY) / 2;
            return;
        }

        if (activePointersRef.current.size === 1) {
            const isMousePan =
                event.pointerType !== "touch" &&
                (event.button === 1 ||
                    event.button === 2 ||
                    (event.button === 0 && event.shiftKey));

            if (isMousePan) {
                event.preventDefault();
                state.mode = "pan";
                state.startX = event.clientX;
                state.startY = event.clientY;
                state.lastX = event.clientX;
                state.lastY = event.clientY;
                state.moved = false;
                state.suppressTap = false;
                return;
            }

            if (event.pointerType !== "touch" && event.button === 0) {
                const rect = canvas.getBoundingClientRect();
                const worldCoord = screenToWorld(
                    event.clientX,
                    event.clientY,
                    rect,
                    viewport,
                    width,
                    height,
                );
                const key = cellKey(worldCoord.x, worldCoord.y);
                const shouldAdd = !aliveCells.has(key);

                state.mode = "paint";
                state.paintAlive = shouldAdd;
                state.lastPaintKey = key;
                state.moved = false;
                state.suppressTap = false;

                setAliveCells((prev) => {
                    const next = new Set(prev);
                    if (shouldAdd) {
                        next.add(key);
                    } else {
                        next.delete(key);
                    }
                    return next;
                });
                return;
            }

            if (event.pointerType === "touch") {
                state.mode = "tap-candidate";
                state.startX = event.clientX;
                state.startY = event.clientY;
                state.lastX = event.clientX;
                state.lastY = event.clientY;
                state.moved = false;
                state.suppressTap = false;
            }
        }
    };

    const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
        if (!activePointersRef.current.has(event.pointerId)) return;

        activePointersRef.current.set(event.pointerId, {
            clientX: event.clientX,
            clientY: event.clientY,
        });

        const canvas = canvasRef.current;
        if (!canvas) return;

        const state = interactionRef.current;
        const rect = canvas.getBoundingClientRect();
        const { scaleX, scaleY } = getCanvasScale(rect);

        if (state.mode === "pinch" && activePointersRef.current.size === 2) {
            const pts = Array.from(activePointersRef.current.values());
            const dx = pts[1].clientX - pts[0].clientX;
            const dy = pts[1].clientY - pts[0].clientY;
            const dist = Math.hypot(dx, dy);
            const centerX = (pts[0].clientX + pts[1].clientX) / 2;
            const centerY = (pts[0].clientY + pts[1].clientY) / 2;

            const prevDist = state.lastPinchDist;
            const prevCenterX = state.lastPinchCenterX;
            const prevCenterY = state.lastPinchCenterY;

            state.lastPinchDist = dist;
            state.lastPinchCenterX = centerX;
            state.lastPinchCenterY = centerY;

            if (
                prevDist &&
                prevDist > 0 &&
                prevCenterX !== null &&
                prevCenterY !== null
            ) {
                const zoomFactor = dist / prevDist;
                const localCenterX = (centerX - rect.left) * scaleX;
                const localCenterY = (centerY - rect.top) * scaleY;
                const panDxLogical = (centerX - prevCenterX) * scaleX;
                const panDyLogical = (centerY - prevCenterY) * scaleY;

                setViewport((prev) => {
                    const worldBeforeX =
                        prev.offsetX + (localCenterX - panDxLogical) / prev.cellSize;
                    const worldBeforeY =
                        prev.offsetY + (localCenterY - panDyLogical) / prev.cellSize;

                    const nextCellSize = Math.min(
                        MAX_CELL_SIZE,
                        Math.max(
                            MIN_CELL_SIZE,
                            Number((prev.cellSize * zoomFactor).toFixed(2)),
                        ),
                    );

                    return {
                        cellSize: nextCellSize,
                        offsetX: worldBeforeX - localCenterX / nextCellSize,
                        offsetY: worldBeforeY - localCenterY / nextCellSize,
                    };
                });
            }
            return;
        }

        if (state.mode === "tap-candidate") {
            const distFromStart = Math.hypot(
                event.clientX - state.startX,
                event.clientY - state.startY,
            );

            if (event.pointerType === "touch" && distFromStart > 6) {
                state.mode = "pan";
                state.moved = true;
                state.lastX = event.clientX;
                state.lastY = event.clientY;
                return;
            }

            if (distFromStart > 4) {
                state.moved = true;
            }
            return;
        }

        if (state.mode === "paint") {
            const worldCoord = screenToWorld(
                event.clientX,
                event.clientY,
                rect,
                viewport,
                width,
                height,
            );
            const key = cellKey(worldCoord.x, worldCoord.y);
            if (key === state.lastPaintKey) return;

            state.lastPaintKey = key;
            const shouldAdd = state.paintAlive;

            setAliveCells((prev) => {
                if (shouldAdd && prev.has(key)) return prev;
                if (!shouldAdd && !prev.has(key)) return prev;
                const next = new Set(prev);
                if (shouldAdd) {
                    next.add(key);
                } else {
                    next.delete(key);
                }
                return next;
            });
            return;
        }

        if (state.mode === "pan") {
            const dxLogical = (event.clientX - state.lastX) * scaleX;
            const dyLogical = (event.clientY - state.lastY) * scaleY;

            if (Math.abs(dxLogical) > 1 || Math.abs(dyLogical) > 1) {
                state.moved = true;
            }

            state.lastX = event.clientX;
            state.lastY = event.clientY;

            setViewport((prev) => ({
                ...prev,
                offsetX: prev.offsetX - dxLogical / prev.cellSize,
                offsetY: prev.offsetY - dyLogical / prev.cellSize,
            }));
        }
    };

    const finishPointer = (
        event: React.PointerEvent<HTMLCanvasElement>,
        isCancel: boolean,
    ) => {
        const canvas = canvasRef.current;
        if (canvas && canvas.hasPointerCapture(event.pointerId)) {
            try {
                canvas.releasePointerCapture(event.pointerId);
            } catch {
                // Ignore if already released
            }
        }

        activePointersRef.current.delete(event.pointerId);
        const state = interactionRef.current;

        if (
            !isCancel &&
            state.mode === "tap-candidate" &&
            !state.moved &&
            !state.suppressTap &&
            (event.button === 0 || event.pointerType === "touch") &&
            !event.shiftKey &&
            canvas
        ) {
            const rect = canvas.getBoundingClientRect();
            const worldCoord = screenToWorld(
                event.clientX,
                event.clientY,
                rect,
                viewport,
                width,
                height,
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

        if (activePointersRef.current.size === 1) {
            const remaining = Array.from(activePointersRef.current.values())[0];
            state.mode = "pan";
            state.suppressTap = true;
            state.lastX = remaining.clientX;
            state.lastY = remaining.clientY;
            state.lastPinchDist = null;
            state.lastPinchCenterX = null;
            state.lastPinchCenterY = null;
            return;
        }

        if (activePointersRef.current.size === 0) {
            state.mode = "idle";
            state.moved = false;
            state.suppressTap = false;
            state.lastPaintKey = null;
            state.lastPinchDist = null;
            state.lastPinchCenterX = null;
            state.lastPinchCenterY = null;
        }
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            const rect = canvas.getBoundingClientRect();
            const scaleX = rect.width > 0 ? width / rect.width : 1;
            const scaleY = rect.height > 0 ? height / rect.height : 1;
            const localX = (event.clientX - rect.left) * scaleX;
            const localY = (event.clientY - rect.top) * scaleY;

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
    }, [width, height]);

    const handleInsertPattern = () => {
        const centerWorld = {
            x: Math.floor(viewport.offsetX + width / (2 * viewport.cellSize)),
            y: Math.floor(viewport.offsetY + height / (2 * viewport.cellSize)),
        };
        const pattern = PATTERNS[selectedPatternId].cells;
        setAliveCells((prev) => stampPatternCentered(prev, pattern, centerWorld));
    };

    const handleRandomize = useCallback(() => {
        setIsRunning(false);
        setGeneration(0);
        const centerX = Math.floor(viewport.offsetX + width / (2 * viewport.cellSize));
        const centerY = Math.floor(viewport.offsetY + height / (2 * viewport.cellSize));
        setAliveCells(
            createRandomRegion(centerX - 25, centerX + 25, centerY - 20, centerY + 20, 0.25),
        );
    }, [viewport.offsetX, viewport.offsetY, viewport.cellSize, width, height]);

    const handleClear = useCallback(() => {
        setIsRunning(false);
        setGeneration(0);
        setAliveCells(new Set<string>());
    }, []);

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

            if (event.code === "Space") {
                event.preventDefault();
                setIsRunning((r) => !r);
            } else if (event.key === "ArrowRight" || event.key === "n" || event.key === "N") {
                if (!isRunning) {
                    event.preventDefault();
                    advanceGeneration();
                }
            } else if (event.key === "c" || event.key === "C") {
                event.preventDefault();
                handleClear();
            } else if (event.key === "r" || event.key === "R") {
                event.preventDefault();
                handleRandomize();
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isRunning, advanceGeneration, handleClear, handleRandomize]);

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
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => finishPointer(e, false)}
                onPointerCancel={(e) => finishPointer(e, true)}
                onContextMenu={(e) => e.preventDefault()}
                className={styles.canvas}
            />

            <p className={styles.hint}>{t.hint}</p>
        </div>
    );
};