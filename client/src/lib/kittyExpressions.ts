import type { PortfolioPoint } from "./portfolio";

export type KittyExpression = "content" | "neutral" | "worried";

export const KITTY_EXPRESSION_LEGEND: Record<
  KittyExpression,
  { label: string; description: string }
> = {
  content: {
    label: "Content",
    description: "Gain above 1%.",
  },
  neutral: {
    label: "Neutral",
    description: "Return within 1% of break-even, or no valid return.",
  },
  worried: {
    label: "Worried",
    description: "Loss below −1%.",
  },
};

export function deriveKittyExpression(
  point: Pick<PortfolioPoint, "pnlPercent" | "investedValue">
): KittyExpression {
  if (!Number.isFinite(point.pnlPercent) || !(point.investedValue > 0)) {
    return "neutral";
  }
  if (point.pnlPercent > 1) return "content";
  if (point.pnlPercent < -1) return "worried";
  return "neutral";
}
