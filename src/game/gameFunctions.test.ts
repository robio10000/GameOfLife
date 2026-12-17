import { describe, expect, it } from "vitest";
import { screenToWorld, worldToScreen } from "./gameFunctions";
import type { ViewportState } from "./infiniteGrid";

function createRect(width: number, height: number, left = 0, top = 0): DOMRect {
    return {
        left,
        top,
        right: left + width,
        bottom: top + height,
        width,
        height,
        x: left,
        y: top,
        toJSON: () => ({}),
    };
}

describe("gameFunctions", () => {
    const viewport: ViewportState = {
        offsetX: -10,
        offsetY: -5,
        cellSize: 20,
    };

    it("converts world coordinates to screen pixels", () => {
        expect(worldToScreen(0, 0, viewport)).toEqual({ px: 200, py: 100 });
        expect(worldToScreen(-10, -5, viewport)).toEqual({ px: 0, py: 0 });
    });

    it("converts screen coordinates to world cells at 1:1 scale", () => {
        const rect = createRect(900, 560, 100, 50);
        // localX = 205 -> 205 / 20 = 10.25 -> -10 + 10.25 = 0.25 -> floor = 0
        // localY = 105 -> 105 / 20 = 5.25 -> -5 + 5.25 = 0.25 -> floor = 0
        expect(screenToWorld(305, 155, rect, viewport, 900, 560)).toEqual({
            x: 0,
            y: 0,
        });
    });

    it("scales CSS coordinates when canvas is rendered smaller than logical size", () => {
        // Rendered at 450x280 (half of logical 900x560)
        const rect = createRect(450, 280, 0, 0);
        // Clicking at CSS (102.5, 52.5) maps to logical (205, 105) -> cell (0, 0)
        expect(screenToWorld(102.5, 52.5, rect, viewport, 900, 560)).toEqual({
            x: 0,
            y: 0,
        });
    });

    it("handles zero-sized DOMRect gracefully without NaN", () => {
        const rect = createRect(0, 0, 0, 0);
        const result = screenToWorld(200, 100, rect, viewport, 900, 560);
        expect(Number.isNaN(result.x)).toBe(false);
        expect(Number.isNaN(result.y)).toBe(false);
        expect(result).toEqual({ x: 0, y: 0 });
    });
});

