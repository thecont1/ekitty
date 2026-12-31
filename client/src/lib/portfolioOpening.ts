import type { MarketProfile } from "@shared/marketProfiles";
import type { PortfolioPoint } from "./portfolio";

export type PortfolioView = "holdings" | "transactions";
export type GuidedQuestionId =
  | "deep-losses"
  | "bangers"
  | "moved-five-percent"
  | "tax-review";

export type GuidedQuestion = {
  id: GuidedQuestionId;
  label: string;
  count: number;
};

export type PortfolioOpening = {
  headline: string;
  gainCount: number;
  questions: GuidedQuestion[];
};

export function isDeepLoss(point: PortfolioPoint) {
  return point.pnlPercent <= -25;
}

export function isBanger(point: PortfolioPoint) {
  return Number.isFinite(point.pnlPercent) && point.pnlPercent > 30;
}

export function isVerifiedFivePercentMove(point: PortfolioPoint) {
  return (
    point.dayChangePercent !== undefined &&
    Number.isFinite(point.dayChangePercent) &&
    Math.abs(point.dayChangePercent) >= 5
  );
}

export function matchesGuidedQuestion(
  point: PortfolioPoint,
  question: GuidedQuestionId
) {
  if (question === "deep-losses") return isDeepLoss(point);
  if (question === "bangers") return isBanger(point);
  if (question === "moved-five-percent")
    return isVerifiedFivePercentMove(point);
  return point.taxSensitive;
}

export function getPortfolioOpening(
  points: PortfolioPoint[],
  view: PortfolioView,
  marketProfile: MarketProfile
): PortfolioOpening {
  const gainCount = points.filter(point => point.pnl > 0).length;
  const noun =
    points.length === 1
      ? view === "holdings"
        ? "kitty"
        : "purchase"
      : view === "holdings"
        ? "kitties"
        : "purchases";
  const questions: GuidedQuestion[] = [];

  const deepLossCount = points.filter(isDeepLoss).length;
  if (deepLossCount > 0) {
    questions.push({
      id: "deep-losses",
      label: "Deep losses",
      count: deepLossCount,
    });
  }

  const bangerCount = points.filter(isBanger).length;
  if (bangerCount > 0) {
    questions.push({
      id: "bangers",
      label: "Bangers",
      count: bangerCount,
    });
  }

  const hasDayChangeData = points.some(point =>
    Number.isFinite(point.dayChangePercent)
  );
  const moverCount = points.filter(isVerifiedFivePercentMove).length;
  if (hasDayChangeData && moverCount > 0) {
    questions.push({
      id: "moved-five-percent",
      label: "Moved ±5% day",
      count: moverCount,
    });
  }

  const taxReviewCount = points.filter(point => point.taxSensitive).length;
  if (marketProfile.taxReviewAgeDays !== null && taxReviewCount > 0) {
    questions.push({
      id: "tax-review",
      label: "Tax review",
      count: taxReviewCount,
    });
  }

  return {
    headline: `${points.length} ${noun}. ${gainCount} in the green.`,
    gainCount,
    questions,
  };
}
