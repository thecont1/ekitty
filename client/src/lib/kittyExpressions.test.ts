import { describe, expect, it } from "vitest";
import { deriveKittyExpression } from "./kittyExpressions";

describe("kitty expressions", () => {
  it("uses the inclusive neutral band around break-even", () => {
    expect(deriveKittyExpression({ pnlPercent: 1, investedValue: 100 })).toBe(
      "neutral"
    );
    expect(deriveKittyExpression({ pnlPercent: -1, investedValue: 100 })).toBe(
      "neutral"
    );
    expect(deriveKittyExpression({ pnlPercent: 0, investedValue: 100 })).toBe(
      "neutral"
    );
  });

  it("shows content above 1% and worry below -1%", () => {
    expect(
      deriveKittyExpression({ pnlPercent: 1.01, investedValue: 100 })
    ).toBe("content");
    expect(
      deriveKittyExpression({ pnlPercent: -1.01, investedValue: 100 })
    ).toBe("worried");
  });

  it("does not invent an expression for zero cost or invalid returns", () => {
    expect(deriveKittyExpression({ pnlPercent: 25, investedValue: 0 })).toBe(
      "neutral"
    );
    expect(
      deriveKittyExpression({ pnlPercent: Number.NaN, investedValue: 100 })
    ).toBe("neutral");
  });
});
