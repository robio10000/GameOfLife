import { describe, expect, it } from "vitest";
import { cellKey, parseCellKey, stepInfiniteGrid } from "./infiniteGrid";
import { BLINKER_PATTERN, GLIDER_PATTERN, stampPattern } from "./patterns";

describe("infiniteGrid", () => {
    it("creates and parses positive and negative cell keys", () => {
        const key = cellKey(-12, 34);
        expect(key).toBe("-12,34");
        expect(parseCellKey(key)).toEqual({ x: -12, y: 34 });
    });

    it("keeps an empty grid empty", () => {
        const next = stepInfiniteGrid(new Set<string>());
        expect(next.size).toBe(0);
    });

    it("kills an isolated cell due to underpopulation", () => {
        const initial = new Set([cellKey(0, 0)]);
        const next = stepInfiniteGrid(initial);
        expect(next.size).toBe(0);
    });

    it("kills a center cell with more than 3 neighbors due to overpopulation", () => {
        const initial = new Set([
            cellKey(0, 0),
            cellKey(1, 0),
            cellKey(-1, 0),
            cellKey(0, 1),
            cellKey(0, -1),
        ]);
        const next = stepInfiniteGrid(initial);
        expect(next.has(cellKey(0, 0))).toBe(false);
    });

    it("preserves a 2x2 block still life", () => {
        const block = new Set([
            cellKey(0, 0),
            cellKey(1, 0),
            cellKey(0, 1),
            cellKey(1, 1),
        ]);
        const next = stepInfiniteGrid(block);
        expect(next).toEqual(block);
    });

    it("oscillates a blinker with period 2", () => {
        const gen0 = stampPattern(new Set<string>(), BLINKER_PATTERN, { x: 0, y: 0 });
        const gen1 = stepInfiniteGrid(gen0);
        expect(gen1).toEqual(new Set([cellKey(1, -1), cellKey(1, 0), cellKey(1, 1)]));

        const gen2 = stepInfiniteGrid(gen1);
        expect(gen2).toEqual(gen0);
    });

    it("moves a glider by (+1, +1) after 4 generations", () => {
        let grid = stampPattern(new Set<string>(), GLIDER_PATTERN, { x: -5, y: -5 });
        for (let i = 0; i < 4; i++) {
            grid = stepInfiniteGrid(grid);
        }

        const expected = stampPattern(new Set<string>(), GLIDER_PATTERN, { x: -4, y: -4 });
        expect(grid).toEqual(expected);
    });
});

