import { describe, expect, it } from "vitest";
import { cellKey } from "./infiniteGrid";
import {
    BLINKER_PATTERN,
    createRandomRegion,
    PATTERN_IDS,
    PATTERNS,
    stampPattern,
    stampPatternCentered,
} from "./patterns";

describe("patterns", () => {
    it("defines non-empty cells for every pattern id", () => {
        for (const id of PATTERN_IDS) {
            expect(PATTERNS[id].id).toBe(id);
            expect(PATTERNS[id].cells.length).toBeGreaterThan(0);
        }
    });

    it("stamps a pattern without mutating the original set", () => {
        const initial = new Set([cellKey(10, 10)]);
        const next = stampPattern(initial, BLINKER_PATTERN, { x: 2, y: 3 });

        expect(initial.size).toBe(1);
        expect(next.has(cellKey(10, 10))).toBe(true);
        expect(next.has(cellKey(2, 3))).toBe(true);
        expect(next.has(cellKey(3, 3))).toBe(true);
        expect(next.has(cellKey(4, 3))).toBe(true);
    });

    it("centers a pattern around the given coordinate", () => {
        const next = stampPatternCentered(new Set<string>(), BLINKER_PATTERN, {
            x: 0,
            y: 0,
        });
        expect(next).toEqual(new Set([cellKey(-1, 0), cellKey(0, 0), cellKey(1, 0)]));
    });

    it("returns the original set when stamping an empty pattern centered", () => {
        const initial = new Set([cellKey(1, 1)]);
        const next = stampPatternCentered(initial, [], { x: 0, y: 0 });
        expect(next).toBe(initial);
    });

    it("creates a random region respecting bounds and probability 0 or 1", () => {
        const empty = createRandomRegion(-2, 2, -1, 1, 0);
        expect(empty.size).toBe(0);

        const full = createRandomRegion(-2, 2, -1, 1, 1);
        expect(full.size).toBe(5 * 3);
        expect(full.has(cellKey(-2, -1))).toBe(true);
        expect(full.has(cellKey(2, 1))).toBe(true);
    });
});

