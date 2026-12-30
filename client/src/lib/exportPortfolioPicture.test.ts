import { describe, expect, it } from "vitest";
import { DEFAULT_MARKET_PROFILE } from "@shared/marketProfiles";
import type { PortfolioPoint } from "./portfolio";
import { formatPortfolioPictureReturn } from "./exportPortfolioPicture";

function point(investedValue: number, pnlPercent: number): PortfolioPoint {
  return {
    id: `point-${investedValue}-${pnlPercent}`,
    company: "Example",
    qty: 1,
    avgPrice: investedValue,
    currentPrice: investedValue * (1 + pnlPercent / 100),
    investedValue,
    currentValue: investedValue * (1 + pnlPercent / 100),
    pnl: investedValue * (pnlPercent / 100),
    pnlPercent,
    lots: [],
    taxSensitive: false,
    isETF: false,
  };
}

describe("portfolio picture return labels", () => {
  it("uses a nonmonetary marker for zero-cost holdings", () => {
    expect(
      formatPortfolioPictureReturn(point(0, 25), DEFAULT_MARKET_PROFILE)
    ).toBe("—");
  });

  it("preserves percentage returns for holdings with a cost basis", () => {
    expect(
      formatPortfolioPictureReturn(point(100, 10), DEFAULT_MARKET_PROFILE)
    ).toBe("+10.0%");
  });
});
