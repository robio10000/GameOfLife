import { describe, expect, it } from "vitest";
import { resolveActiveLocale } from "./useControllableLocale";

describe("resolveActiveLocale", () => {
  it("uses controlled locale when provided", () => {
    expect(resolveActiveLocale("en", "de")).toBe("en");
    expect(resolveActiveLocale("de", "en")).toBe("de");
  });

  it("falls back to internal locale when uncontrolled", () => {
    expect(resolveActiveLocale(undefined, "de")).toBe("de");
    expect(resolveActiveLocale(undefined, "en")).toBe("en");
  });
});
