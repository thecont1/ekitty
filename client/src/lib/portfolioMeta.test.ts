import { describe, expect, it } from "vitest";
import { parsePortfolioMeta } from "./portfolioMeta";

describe("portfolio metadata", () => {
  it("accepts only a real ISO calendar price date", () => {
    expect(parsePortfolioMeta({ pricesAsOf: "2026-12-30" })).toEqual({
      pricesAsOf: "2026-12-30",
    });
    expect(parsePortfolioMeta({ pricesAsOf: "2026-02-30" })).toEqual({
      pricesAsOf: null,
    });
    expect(parsePortfolioMeta({ pricesAsOf: "30 Dec 2026" })).toEqual({
      pricesAsOf: null,
    });
  });

  it("fails closed when metadata is missing or malformed", () => {
    expect(parsePortfolioMeta(null)).toEqual({ pricesAsOf: null });
    expect(parsePortfolioMeta({})).toEqual({ pricesAsOf: null });
    expect(parsePortfolioMeta({ pricesAsOf: 20261230 })).toEqual({
      pricesAsOf: null,
    });
  });
});
