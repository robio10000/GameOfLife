import { describe, expect, it } from "vitest";
import { normalizeElementSize } from "./useElementSize";

describe("normalizeElementSize", () => {
  it("rounds valid positive dimensions to integers", () => {
    expect(normalizeElementSize(899.6, 560.2)).toEqual({
      width: 900,
      height: 560,
    });
  });

  it("returns null for non-positive or non-finite dimensions", () => {
    expect(normalizeElementSize(0, 500)).toBeNull();
    expect(normalizeElementSize(500, -10)).toBeNull();
    expect(normalizeElementSize(Number.NaN, 500)).toBeNull();
    expect(normalizeElementSize(500, Number.POSITIVE_INFINITY)).toBeNull();
  });
});
