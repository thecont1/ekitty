import { memo, useCallback, useEffect, useId, useRef, useState } from "react";
import PortfolioKittySvg from "@/components/PortfolioKittySvg";
import { COSTUME_LEGEND, type CostumeId } from "@/lib/portfolioCostumes";
import {
  formatCurrency,
  formatPrice,
  type PortfolioPoint,
} from "@/lib/portfolio";
import {
  DEFAULT_MARKET_PROFILE,
  formatMarketDate,
  formatMarketNumber,
  type MarketProfile,
} from "@shared/marketProfiles";
import type { PackRect } from "@/lib/packField";
import {
  deriveKittyExpression,
  KITTY_EXPRESSION_LEGEND,
} from "@/lib/kittyExpressions";
import {
  DAY_MOVE_COLOR_DARK,
  DAY_MOVE_COLOR_LIGHT,
  type EmphasisStyle,
  type PigmentStyle,
  type VisualLens,
} from "@/lib/portfolioVisuals";

export type VisiblePoint = {
  point: PortfolioPoint;
  size: number;
  stroke: number;
  pigment: PigmentStyle;
  emphasis: EmphasisStyle;
  bobDuration: number;
};

export type CatGlyphLayout = {
  box: PackRect;
  catX: number;
  catY: number;
  labelLines: string[];
  labelWidth: number;
  returnText: string;
  dayMoveText?: string;
  showLabel: boolean;
};

export type CatGlyphProps = VisiblePoint & {
  visualLens: VisualLens;
  focused: boolean;
  frozen: boolean;
  searchHidden: boolean;
  searchTerm: string;
  searchMatch: boolean;
  showBadges: boolean;
  showHalos: boolean;
  darkMode: boolean;
  costumes?: readonly CostumeId[];
  marketProfile?: MarketProfile;
  onHover: () => void;
  onLeave: (relatedTarget?: Node | null) => void;
  onFocused?: (id: string, keyboard: boolean) => void;
  onPreviewActivate?: (id: string) => void;
  onClick: (id: string) => void;
  guidedFilterActive?: boolean;
  guidedMatch?: boolean;
  layout?: CatGlyphLayout;
  detailsId?: string;
  detailsCapability?: boolean;
  tabIndexOverride?: number;
  muted?: boolean;
  transaction?: boolean;
  focusRingWidth?: number;
  focusRingOffset?: number;
  stateRingScale?: number;
  focusScrollMarginTop?: number;
  focusScrollMarginBottom?: number;
  inView?: boolean;
  pageVisible?: boolean;
};

function variationOf(value: string) {
  return (
    Array.from(value).reduce(
      (result, character) =>
        ((result << 5) - result + character.charCodeAt(0)) | 0,
      0
    ) >>> 0
  );
}

export const CatGlyph = memo(function CatGlyph({
  point,
  size,
  stroke,
  pigment,
  emphasis,
  bobDuration,
  visualLens,
  focused,
  frozen,
  searchHidden,
  searchTerm,
  searchMatch,
  showBadges,
  showHalos,
  darkMode,
  costumes = [],
  marketProfile = DEFAULT_MARKET_PROFILE,
  onHover,
  onLeave,
  onFocused,
  onPreviewActivate,
  onClick,
  guidedFilterActive = false,
  guidedMatch = false,
  layout,
  detailsId,
  detailsCapability,
  tabIndexOverride,
  muted = false,
  transaction = false,
  focusRingWidth = 2,
  focusRingOffset = 2,
  stateRingScale = 1,
  focusScrollMarginTop,
  focusScrollMarginBottom,
  inView = true,
  pageVisible = true,
}: CatGlyphProps) {
  const variation = variationOf(point.id);
  const lean = (variation % 11) - 5;
  const skew = ((variation >>> 11) % 9) - 4;
  const bobStyle =
    frozen || !inView || !pageVisible
      ? undefined
      : {
          animationName: "kitty-bob",
          animationDuration: `${bobDuration}s`,
          animationTimingFunction: "cubic-bezier(.42,0,.3,1)",
          animationIterationCount: "infinite",
          animationDirection: "alternate",
          animationDelay: `-${(variation % 3000) / 1000}s`,
        };
  const hasDayMove =
    point.dayChangePercent !== undefined &&
    Math.abs(point.dayChangePercent) >= 2;
  const dayMoveLabel = hasDayMove
    ? `, ${point.dayChangePercent! >= 0 ? "up" : "down"} ${Math.abs(point.dayChangePercent!).toFixed(1)} percent since previous close`
    : "";
  const pnlDescription =
    point.investedValue === 0
      ? "zero cost"
      : point.pnl === 0
        ? "no unrealized profit or loss"
        : `${point.pnl > 0 ? "profit" : "loss"} ${formatCurrency(Math.abs(point.pnl), marketProfile)}, ${Math.abs(point.pnlPercent).toFixed(1)} percent`;
  const transactionDescription = transaction
    ? `; purchase date ${point.oldestDate ? formatMarketDate(point.oldestDate, marketProfile) : "unavailable"}; quantity ${formatMarketNumber(point.qty, marketProfile)}; average buy ${formatPrice(point.avgPrice, marketProfile)}; invested ${formatCurrency(point.investedValue, marketProfile)}; current value ${formatCurrency(point.currentValue, marketProfile)}`
    : "";
  const returnClass =
    point.investedValue === 0
      ? darkMode
        ? "text-stone-300"
        : "text-stone-600"
      : point.pnl > 0
        ? darkMode
          ? "text-[#4ade80]"
          : "text-[#087548]"
        : point.pnl < 0
          ? darkMode
            ? "text-[#ff8a8a]"
            : "text-[#c52222]"
          : darkMode
            ? "text-stone-300"
            : "text-stone-600";
  const boxWidth = layout ? layout.box.right - layout.box.left : size;
  const boxHeight = layout ? layout.box.bottom - layout.box.top : size;
  const artLeft = layout ? layout.catX - layout.box.left - size / 2 : 0;
  const artTop = layout ? layout.catY - layout.box.top - size / 2 : 0;
  const labelTop = artTop + size + (point.isETF ? 8 : 2);
  const expression = deriveKittyExpression(point);
  const labelId = useId();
  const descriptionId = useId();
  const accessibleDescription = `${pnlDescription}${transactionDescription}; active ${visualLens.replaceAll("-", " ")} lens${dayMoveLabel}${point.isETF ? ", ETF" : ""}${point.taxSensitive ? ", loss-review flag" : ""}${guidedFilterActive ? (guidedMatch ? ", matches active question" : ", does not match active question") : ""}${costumes.length ? `; costumes: ${costumes.map(id => COSTUME_LEGEND[id].label).join(", ")}` : ""}; ${KITTY_EXPRESSION_LEGEND[expression].label.toLowerCase()} expression${onPreviewActivate ? "; press Enter or Space to open the details preview" : ""}`;
  const [reacting, setReacting] = useState(false);
  const reactionTimerRef = useRef<number | null>(null);
  const triggerReaction = useCallback(() => {
    if (frozen || reactionTimerRef.current !== null) return;
    setReacting(true);
    reactionTimerRef.current = window.setTimeout(() => {
      reactionTimerRef.current = null;
      setReacting(false);
    }, 240);
  }, [frozen]);

  useEffect(() => {
    if (frozen && reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
      reactionTimerRef.current = null;
      setReacting(false);
    }
  }, [frozen]);

  useEffect(
    () => () => {
      if (reactionTimerRef.current !== null)
        window.clearTimeout(reactionTimerRef.current);
    },
    []
  );

  return (
    <button
      type="button"
      tabIndex={tabIndexOverride ?? (searchHidden ? -1 : 0)}
      data-point-id={point.id}
      data-expression={expression}
      data-in-view={inView ? "true" : undefined}
      data-bob-active={!frozen && inView && pageVisible ? "true" : undefined}
      aria-labelledby={`${labelId} ${descriptionId}`}
      aria-controls={focused ? detailsId : undefined}
      aria-expanded={
        detailsCapability ? focused && Boolean(detailsId) : undefined
      }
      className="group absolute z-10 block origin-center border-0 bg-transparent p-0 outline-none focus-visible:z-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      style={
        layout
          ? {
              width: boxWidth,
              height: boxHeight,
              outlineWidth: focusRingWidth,
              outlineOffset: focusRingOffset,
              scrollMarginTop: focusScrollMarginTop,
              scrollMarginBottom: focusScrollMarginBottom,
            }
          : {
              width: size,
              height: size,
              transform: "translate(-50%, -50%)",
              outlineWidth: focusRingWidth,
              outlineOffset: focusRingOffset,
            }
      }
      onMouseEnter={() => {
        onHover();
        triggerReaction();
      }}
      onMouseLeave={event => onLeave(event.relatedTarget as Node | null)}
      onFocus={event => {
        const keyboard = event.currentTarget.matches(":focus-visible");
        onHover();
        onFocused?.(point.id, keyboard);
        triggerReaction();
      }}
      onBlur={event => onLeave(event.relatedTarget as Node | null)}
      onPointerDown={event => event.stopPropagation()}
      onKeyDown={event => {
        if (onPreviewActivate && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          triggerReaction();
          onPreviewActivate(point.id);
        }
      }}
      onClick={() => {
        triggerReaction();
        onClick(point.id);
      }}
    >
      {!layout?.showLabel && (
        <span id={labelId} className="sr-only">
          {point.company}
        </span>
      )}
      <span id={descriptionId} className="sr-only">
        {accessibleDescription}
      </span>
      <span
        className="relative block h-full w-full"
        style={{ transform: `rotate(${lean}deg) skewX(${skew}deg)` }}
      >
        <span
          className="relative block h-full w-full"
          style={{
            ...bobStyle,
            ...(layout
              ? {
                  position: "absolute",
                  left: artLeft,
                  top: artTop,
                  width: size,
                  height: size,
                }
              : {}),
          }}
        >
          <span
            data-kitty-art={point.id}
            data-reacting={reacting ? "true" : undefined}
            data-muted={muted || undefined}
            className={`relative block h-full w-full ${muted ? "grayscale-[.32]" : ""}`}
          >
            {showHalos && emphasis.haloOpacity > 0 && (
              <span
                aria-hidden="true"
                data-ring="emphasis"
                className="absolute inset-[3%] rounded-full border-current"
                style={{
                  borderStyle: point.pnl < 0 ? "dashed" : "solid",
                  borderWidth: emphasis.haloWidth,
                  opacity: emphasis.haloOpacity,
                  color: pigment.ink,
                }}
              />
            )}
            <PortfolioKittySvg
              stroke={pigment.ink}
              fill={pigment.fill}
              fillOpacity={pigment.fillOpacity}
              strokeWidth={stroke}
              costumes={costumes}
              darkMode={darkMode}
              expression={expression}
              className="block h-full w-full overflow-visible"
            />
          </span>
          {point.isETF && !costumes.includes("basket") && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-[60%] top-[76%] rounded-sm border border-[#9AA5AA] bg-white/95 px-[5%] py-[1.5%] font-mono text-[12px] font-semibold leading-none tracking-[.08em] text-stone-700 shadow-[0_1px_3px_rgba(41,37,36,.12)]"
            >
              ETF
            </span>
          )}
          {focused && (
            <span
              aria-hidden="true"
              data-ring="focus"
              className="absolute inset-[5%] rounded-full border-[var(--focus-ring)] dark:shadow-[0_0_0_2px_#f5f5f4]"
              style={{
                borderStyle: "solid",
                borderWidth: 1.5 * stateRingScale,
              }}
            />
          )}
          {searchMatch && searchTerm && (
            <span
              aria-hidden="true"
              data-ring="search"
              className="absolute inset-[2%] rounded-full border-[var(--focus-ring)]"
              style={{
                borderStyle: "dotted",
                borderWidth: 2 * stateRingScale,
              }}
            />
          )}
          {point.taxSensitive && (
            <span
              aria-hidden="true"
              data-tax-medallion
              className={`absolute left-[47.77%] top-[58.25%] h-[10%] min-h-[12px] w-[10%] min-w-[12px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.25px] border-black bg-[#D8AE37] shadow-[0_0_0_1px_rgba(255,255,255,.65)] ${muted ? "opacity-40" : ""}`}
            />
          )}
          {(showBadges || (layout && !layout.showLabel)) && (
            <span
              aria-hidden="true"
              className="absolute bottom-[14%] right-[16%] grid h-[12%] min-h-[13px] w-[12%] min-w-[13px] place-items-center rounded-full border border-current bg-white/90 font-mono text-[12px] font-bold leading-none text-stone-800"
            >
              {emphasis.symbol}
            </span>
          )}
        </span>
      </span>
      {layout?.showLabel && (
        <span
          id={labelId}
          data-kitty-label
          className={`pointer-events-none absolute left-1/2 -translate-x-1/2 px-1 text-center font-mono text-[12px] leading-[14px] ${darkMode ? "bg-[#101617]" : "bg-white"}`}
          style={{ top: labelTop, width: layout.labelWidth + 8 }}
        >
          {layout.labelLines.map((line, index) => (
            <span
              key={`${line}-${index}`}
              className={`block min-h-[14px] ${darkMode ? "text-stone-100" : "text-stone-900"}`}
            >
              {line}{" "}
            </span>
          ))}
          <span
            className={`mt-0.5 block min-h-[14px] font-semibold ${returnClass}`}
          >
            {layout.returnText}{" "}
          </span>
          {layout.dayMoveText && (
            <span
              className="block min-h-[14px]"
              style={{
                color: darkMode ? DAY_MOVE_COLOR_DARK : DAY_MOVE_COLOR_LIGHT,
              }}
            >
              {layout.dayMoveText}
            </span>
          )}
        </span>
      )}
    </button>
  );
});
