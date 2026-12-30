import { formatCurrency, type PortfolioPoint } from "@/lib/portfolio";
import type { MarketProfile } from "@shared/marketProfiles";

export const KITTY_LABEL_FONT_SIZE = 12;
export const KITTY_LABEL_LINE_HEIGHT = 14;
export const KITTY_LABEL_BLOCK_GAP = 6;

export type KittyLabelMeasurement = {
  lines: string[];
  width: number;
  height: number;
  returnText: string;
  dayMoveText?: string;
};

/** Split on word boundaries into at most two lines without truncating the name. */
export function wrapKittyName(
  name: string,
  maxWidth: number,
  measure: (text: string) => number
) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  if (words.length === 1 || measure(name) <= maxWidth) return [name.trim()];

  let bestLines = [name.trim()];
  let bestWidth = measure(name);
  for (let split = 1; split < words.length; split += 1) {
    const lines = [
      words.slice(0, split).join(" "),
      words.slice(split).join(" "),
    ];
    const width = Math.max(...lines.map(measure));
    if (width < bestWidth) {
      bestLines = lines;
      bestWidth = width;
    }
  }
  return bestLines;
}

export function formatKittyReturn(
  point: PortfolioPoint,
  marketProfile: MarketProfile
) {
  if (point.investedValue === 0)
    return `${formatCurrency(0, marketProfile)} cost`;
  const sign = point.pnl > 0 ? "+" : point.pnl < 0 ? "−" : "";
  return `${sign}${Math.abs(point.pnlPercent).toFixed(1)}%`;
}

export function formatKittyDayMove(point: PortfolioPoint) {
  if (
    point.dayChangePercent === undefined ||
    Math.abs(point.dayChangePercent) < 2
  )
    return undefined;
  return `${point.dayChangePercent >= 0 ? "↑" : "↓"} ${Math.abs(point.dayChangePercent).toFixed(1)}% day`;
}

function buildLabelMeasurements(
  points: PortfolioPoint[],
  marketProfile: MarketProfile,
  maxWidth: number,
  measure: (text: string) => number
) {
  return Object.fromEntries(
    points.map(point => {
      const lines = wrapKittyName(point.company, maxWidth, measure);
      const returnText = formatKittyReturn(point, marketProfile);
      const dayMoveText = formatKittyDayMove(point);
      const width = Math.max(
        ...lines.map(measure),
        measure(returnText),
        dayMoveText ? measure(dayMoveText) : 0
      );
      const height =
        lines.length * KITTY_LABEL_LINE_HEIGHT +
        KITTY_LABEL_LINE_HEIGHT +
        (dayMoveText ? KITTY_LABEL_LINE_HEIGHT : 0) +
        KITTY_LABEL_BLOCK_GAP +
        (point.isETF ? KITTY_LABEL_BLOCK_GAP : 0);
      return [point.id, { lines, width, height, returnText, dayMoveText }];
    })
  );
}

export function measureKittyLabels(
  points: PortfolioPoint[],
  marketProfile: MarketProfile,
  maxWidth: number,
  documentRef: Document
): Record<string, KittyLabelMeasurement> {
  const canvas = documentRef.createElement("canvas");
  const context = canvas.getContext("2d");
  if (context) {
    context.font = `${KITTY_LABEL_FONT_SIZE}px "DM Mono", ui-monospace, monospace`;
  }
  const measure = context
    ? (text: string) => context.measureText(text).width
    : (text: string) => text.length * KITTY_LABEL_FONT_SIZE * 0.62;
  return buildLabelMeasurements(points, marketProfile, maxWidth, measure);
}

export async function measureKittyLabelsWhenReady(
  points: PortfolioPoint[],
  marketProfile: MarketProfile,
  maxWidth: number,
  documentRef: Document
) {
  await documentRef.fonts.ready;
  return measureKittyLabels(points, marketProfile, maxWidth, documentRef);
}
