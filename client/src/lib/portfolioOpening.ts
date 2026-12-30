import type { MarketProfile } from "@shared/marketProfiles";
import type { PortfolioPoint } from "./portfolio";

export type PortfolioView = "holdings" | "transactions";
export type GuidedQuestionId =
  | "deep-losses"
  | "moved-two-percent"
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

export function isVerifiedTwoPercentMove(point: PortfolioPoint) {
  return (
    point.dayChangePercent !== undefined &&
    Math.abs(point.dayChangePercent) >= 2
  );
}

export function matchesGuidedQuestion(
  point: PortfolioPoint,
  question: GuidedQuestionId
) {
  if (question === "deep-losses") return isDeepLoss(point);
  if (question === "moved-two-percent") return isVerifiedTwoPercentMove(point);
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

  const hasDayChangeData = points.some(
    point => point.dayChangePercent !== undefined
  );
  const moverCount = points.filter(isVerifiedTwoPercentMove).length;
  if (hasDayChangeData && moverCount > 0) {
    questions.push({
      id: "moved-two-percent",
      label: "Moved 2%+",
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
