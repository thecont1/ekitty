import { readFileSync } from "node:fs";
import {
  DEFAULT_MARKET_PROFILE,
  MARKET_PROFILES,
} from "@shared/marketProfiles";
import { describe, expect, it } from "vitest";
import {
  asHoldingPoints,
  asTransactionPoints,
  parsePortfolioCsv,
  type PortfolioPoint,
} from "./portfolio";
import {
  getPortfolioOpening,
  isBanger,
  isDeepLoss,
  isVerifiedFivePercentMove,
  matchesGuidedQuestion,
} from "./portfolioOpening";

function point(overrides: Partial<PortfolioPoint> = {}): PortfolioPoint {
  return {
    id: "point",
    company: "Example",
    qty: 1,
    avgPrice: 100,
    currentPrice: 100,
    investedValue: 100,
    currentValue: 100,
    pnl: 0,
    pnlPercent: 0,
    lots: [],
    taxSensitive: false,
    isETF: false,
    ...overrides,
  };
}

describe("portfolio opening", () => {
  it("builds the factual headline and only supported, non-empty questions", () => {
    const points = [
      point({ id: "gain", pnl: 40, pnlPercent: 40 }),
      point({ id: "flat" }),
      point({
        id: "deep",
        pnl: -30,
        pnlPercent: -30,
        dayChangePercent: -5.1,
        taxSensitive: true,
      }),
      point({ id: "small-loss", pnl: -5, pnlPercent: -5 }),
    ];

    expect(
      getPortfolioOpening(points, "holdings", DEFAULT_MARKET_PROFILE)
    ).toEqual({
      headline: "4 kitties. 1 in the green.",
      gainCount: 1,
      questions: [
        { id: "deep-losses", label: "Deep losses", count: 1 },
        { id: "bangers", label: "Bangers", count: 1 },
        { id: "moved-five-percent", label: "Moved ±5% day", count: 1 },
        { id: "tax-review", label: "Tax review", count: 1 },
      ],
    });
    expect(
      getPortfolioOpening(points, "transactions", DEFAULT_MARKET_PROFILE)
        .headline
    ).toBe("4 purchases. 1 in the green.");
  });

  it("uses inclusive thresholds and never invents day-change data", () => {
    expect(isDeepLoss(point({ pnlPercent: -25 }))).toBe(true);
    expect(isDeepLoss(point({ pnlPercent: -24.99 }))).toBe(false);
    expect(isBanger(point({ pnlPercent: 30 }))).toBe(false);
    expect(isBanger(point({ pnlPercent: 30.01 }))).toBe(true);
    expect(isVerifiedFivePercentMove(point({ dayChangePercent: 5 }))).toBe(
      true
    );
    expect(isVerifiedFivePercentMove(point({ dayChangePercent: -5 }))).toBe(
      true
    );
    expect(isVerifiedFivePercentMove(point({ dayChangePercent: 4.99 }))).toBe(
      false
    );
    expect(isVerifiedFivePercentMove(point())).toBe(false);
  });

  it("hides questions when their supporting data or market rule is absent", () => {
    const points = [point({ pnl: 10, pnlPercent: 10 })];
    expect(
      getPortfolioOpening(points, "holdings", MARKET_PROFILES.singapore)
        .questions
    ).toEqual([]);
  });

  it("matches each guided question without changing portfolio data", () => {
    const deep = point({
      pnlPercent: -30,
      dayChangePercent: 5.1,
      taxSensitive: true,
    });
    expect(matchesGuidedQuestion(deep, "deep-losses")).toBe(true);
    expect(matchesGuidedQuestion(deep, "moved-five-percent")).toBe(true);
    expect(matchesGuidedQuestion(deep, "tax-review")).toBe(true);
    expect(matchesGuidedQuestion(point({ pnlPercent: 31 }), "bangers")).toBe(
      true
    );
    expect(
      matchesGuidedQuestion(point({ pnlPercent: -1 }), "deep-losses")
    ).toBe(false);
  });

  it("keeps the canonical portfolio headline and question counts exact", () => {
    const csv = readFileSync(
      new URL("../../public/data/portfolio.csv", import.meta.url),
      "utf8"
    );
    const { records } = parsePortfolioCsv(csv);
    const holdings = getPortfolioOpening(
      asHoldingPoints(records),
      "holdings",
      DEFAULT_MARKET_PROFILE
    );
    const transactions = getPortfolioOpening(
      asTransactionPoints(records),
      "transactions",
      DEFAULT_MARKET_PROFILE
    );

    expect(holdings.headline).toBe("80 kitties. 26 in the green.");
    expect(holdings.questions.map(question => question.count)).toEqual([
      24, 14, 3, 42,
    ]);
    expect(transactions.headline).toBe("185 purchases. 61 in the green.");
    expect(transactions.questions.map(question => question.count)).toEqual([
      73, 31, 9, 95,
    ]);
  });
});
