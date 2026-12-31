import { useState, type RefObject } from "react";
import { Check, ChevronDown, ChevronUp, X } from "lucide-react";
import { formatCurrency, type PortfolioStats } from "@/lib/portfolio";
import type {
  GuidedQuestion,
  GuidedQuestionId,
  PortfolioView,
} from "@/lib/portfolioOpening";
import {
  DEFAULT_MARKET_PROFILE,
  formatMarketDate,
  type MarketProfile,
} from "@shared/marketProfiles";
import PortfolioKittySvg from "./PortfolioKittySvg";
import type { CostumeId } from "@/lib/portfolioCostumes";

type PortfolioHeaderProps = {
  stats: PortfolioStats;
  headline: string;
  gainCount: number;
  hasPortfolio: boolean;
  darkMode: boolean;
  marketProfile?: MarketProfile;
  viewMode: PortfolioView;
  onViewModeChange: (mode: PortfolioView) => void;
  dataSource: "demo" | "imported" | null;
  pricesAsOf: string | null;
  importedAt: string | null;
  questions: GuidedQuestion[];
  activeQuestion: GuidedQuestionId | null;
  onQuestionToggle: (question: GuidedQuestionId) => void;
  costumeOptions: Array<{
    id: CostumeId;
    label: string;
    count: number;
    present: boolean;
    description: string;
  }>;
  activeCostumes: CostumeId[];
  onCostumeToggle: (id: CostumeId) => void;
  filterStatus: string;
  guideVisible: boolean;
  onDismissGuide: () => void;
  onFind: () => void;
  findOpen: boolean;
  findButtonRef?: RefObject<HTMLButtonElement | null>;
  inert?: boolean;
};

export default function PortfolioHeader({
  stats,
  headline,
  gainCount,
  hasPortfolio,
  darkMode,
  marketProfile = DEFAULT_MARKET_PROFILE,
  viewMode,
  onViewModeChange,
  dataSource,
  pricesAsOf,
  importedAt,
  questions,
  activeQuestion,
  onQuestionToggle,
  costumeOptions,
  activeCostumes,
  onCostumeToggle,
  filterStatus,
  guideVisible,
  onDismissGuide,
  onFind,
  findOpen,
  findButtonRef,
  inert = false,
}: PortfolioHeaderProps) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [summaryCollapsed, setSummaryCollapsed] = useState(false);
  const positive = stats.totalUnrealizedPnl >= 0;
  const sign = positive ? "+" : "−";
  const pnlClass = positive
    ? darkMode
      ? "text-[#4ade80]"
      : "text-[#087548]"
    : darkMode
      ? "text-[#ff8a8a]"
      : "text-[#c52222]";
  const mutedClass = darkMode ? "text-stone-300" : "text-stone-700";
  const panelClass = darkMode
    ? "border-[#49636a] bg-[#101617]/95 text-stone-100"
    : "border-stone-300 bg-[#faf9f5]/95 text-stone-900";
  const sourceLabel =
    dataSource === "imported" ? "Your portfolio" : "Demo portfolio";
  const freshness =
    dataSource === "imported"
      ? `Imported${importedAt ? ` ${formatMarketDate(importedAt, marketProfile)}` : " · date not recorded"} · Price date not supplied`
      : pricesAsOf
        ? `Prices as of ${formatMarketDate(pricesAsOf, marketProfile)}`
        : "Price date not supplied";

  return (
    <header
      id="ekitty-header"
      inert={inert}
      tabIndex={0}
      aria-label="Portfolio summary"
      data-summary-collapsed={summaryCollapsed || undefined}
      className={`portfolio-header fixed left-3 top-[max(12px,env(safe-area-inset-top))] z-[60] max-h-[calc(100dvh-24px)] w-[min(360px,calc(100vw-24px))] overflow-y-auto rounded-2xl border shadow-[0_18px_46px_-32px_rgba(41,37,36,.55)] ${summaryCollapsed ? "px-3 py-2" : "px-5 py-4"} ${darkMode ? "dark " : ""}${panelClass}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-serif text-[30px] font-medium leading-none tracking-[-0.02em]">
            ekitty purrrtfolio
          </p>
          <p className={`mt-2 font-mono text-[12px] leading-4 ${mutedClass}`}>
            {sourceLabel}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setSummaryCollapsed(current => !current)}
            aria-label={
              summaryCollapsed
                ? "Expand portfolio summary"
                : "Collapse portfolio summary"
            }
            aria-expanded={!summaryCollapsed}
            aria-controls="portfolio-summary"
            className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full border border-stone-300 bg-white text-stone-700 transition active:scale-[.98] dark:border-[#49636a] dark:bg-[#142022] dark:text-stone-200"
          >
            {summaryCollapsed ? (
              <ChevronDown aria-hidden="true" size={18} />
            ) : (
              <ChevronUp aria-hidden="true" size={18} />
            )}
          </button>
        </div>
      </div>

      <h1
        id="portfolio-headline"
        tabIndex={-1}
        className={
          summaryCollapsed
            ? "sr-only"
            : "mt-5 font-serif text-[30px] font-medium leading-[1.08] tracking-[-0.03em]"
        }
      >
        <span className="block">
          {hasPortfolio ? headline : "Portfolio field"}
        </span>{" "}
        {hasPortfolio && (
          <span
            className={`block text-[20px] leading-snug tracking-[-0.01em] ${mutedClass}`}
          >
            {gainCount} in the green.
          </span>
        )}
      </h1>
      <p className="sr-only" role="status" aria-atomic="true">
        {dataSource === null
          ? "Loading portfolio…"
          : `${sourceLabel}. ${freshness}`}
      </p>

      <div id="portfolio-summary" hidden={summaryCollapsed}>
        {hasPortfolio && (
          <>
            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-stone-300 bg-white p-3 font-mono tabular-nums dark:border-[#49636a] dark:bg-[#142022]">
              <div className="min-w-0">
                <dt className={`text-[12px] leading-4 ${mutedClass}`}>
                  Invested
                </dt>
                <dd className="mt-1 break-words text-[16px] font-semibold leading-5">
                  {formatCurrency(stats.totalInvestedValue, marketProfile)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className={`text-[12px] leading-4 ${mutedClass}`}>
                  Unrealized
                </dt>
                <dd
                  className={`mt-1 break-words text-[16px] font-semibold leading-5 ${pnlClass}`}
                >
                  {sign}
                  {formatCurrency(
                    Math.abs(stats.totalUnrealizedPnl),
                    marketProfile
                  )}{" "}
                  ({sign}
                  {Math.abs(stats.totalUnrealizedPnlPercent).toFixed(2)}%)
                </dd>
              </div>
            </dl>
            <div
              role="group"
              aria-label="Portfolio view"
              className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-stone-300 bg-white p-1 dark:border-[#49636a] dark:bg-[#142022]"
            >
              {(
                [
                  ["holdings", "Holdings"],
                  ["transactions", "Transactions"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={viewMode === mode}
                  onClick={() => onViewModeChange(mode)}
                  className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 py-2 font-mono text-[12px] font-semibold transition ${
                    viewMode === mode
                      ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                      : mutedClass
                  }`}
                >
                  {viewMode === mode && (
                    <Check aria-hidden="true" size={14} className="shrink-0" />
                  )}
                  {label}
                </button>
              ))}
            </div>

            <p className={`mt-3 font-mono text-[12px] leading-4 ${mutedClass}`}>
              {freshness}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setReviewOpen(current => !current)}
                aria-expanded={reviewOpen}
                aria-controls="portfolio-review"
                className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 font-mono text-[12px] font-semibold text-stone-700 transition active:scale-[.98] dark:border-[#49636a] dark:bg-[#142022] dark:text-stone-200"
              >
                {reviewOpen ? "Hide review" : "Review"}
              </button>
              <button
                ref={findButtonRef}
                type="button"
                onClick={onFind}
                aria-label="Find"
                aria-expanded={findOpen}
                aria-controls="holding-search"
                className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 font-mono text-[12px] font-semibold text-stone-700 transition active:scale-[.98] dark:border-[#49636a] dark:bg-[#142022] dark:text-stone-200"
              >
                Find
              </button>
            </div>

            <div
              id="portfolio-review"
              className={`${reviewOpen ? "block" : "hidden"} mt-4 md:mt-5 md:block`}
            >
              <h2 id="portfolio-review-title" className="control-label">
                Review
              </h2>
              {questions.length > 0 && (
                <div
                  role="group"
                  aria-label="Portfolio questions"
                  className="mt-3 grid grid-cols-2 gap-2"
                >
                  {questions.map(question => (
                    <button
                      key={question.id}
                      type="button"
                      aria-pressed={activeQuestion === question.id}
                      onClick={() => onQuestionToggle(question.id)}
                      className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left font-mono text-[12px] leading-4 transition active:scale-[.98] ${
                        activeQuestion === question.id
                          ? "border-[#D8AE37] bg-[#f3ead0] text-stone-900 dark:bg-[#3b3522] dark:text-[#f7e7ad]"
                          : "border-stone-300 bg-white text-stone-700 dark:border-[#49636a] dark:bg-[#142022] dark:text-stone-200"
                      }`}
                    >
                      {activeQuestion === question.id && (
                        <Check
                          aria-hidden="true"
                          size={14}
                          className="shrink-0"
                        />
                      )}
                      <span>{question.label}</span>
                      <span className="tabular-nums">{question.count}</span>
                    </button>
                  ))}
                </div>
              )}

              <p
                data-filter-status
                className={`mt-3 font-mono text-[12px] leading-5 ${mutedClass}`}
              >
                {filterStatus}
              </p>

              {costumeOptions.length > 0 && (
                <div className="mt-5">
                  <h3
                    id="portfolio-costume-filters-title"
                    className="control-label"
                  >
                    Costume filters
                  </h3>
                  <div
                    role="group"
                    aria-labelledby="portfolio-costume-filters-title"
                    className="mt-3 grid grid-cols-3 gap-1"
                  >
                    {costumeOptions.map(option => {
                      const active = activeCostumes.includes(option.id);
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          aria-label={`${option.label}, ${option.count} ${option.count === 1 ? "kitty" : "kitties"}`}
                          title={option.description}
                          disabled={!option.present}
                          onClick={() => onCostumeToggle(option.id)}
                          className={`relative flex min-h-[92px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 font-mono text-[12px] leading-4 transition active:scale-[.98] ${
                            active
                              ? "border-[#D8AE37] bg-[#f3ead0] text-stone-900 dark:bg-[#3b3522] dark:text-[#f7e7ad]"
                              : option.present
                                ? "border-stone-300 bg-white text-stone-700 dark:border-[#49636a] dark:bg-[#142022] dark:text-stone-200"
                                : "border-stone-300 bg-white opacity-40 grayscale dark:border-[#49636a] dark:bg-[#142022]"
                          }`}
                        >
                          {active && (
                            <Check
                              aria-hidden="true"
                              size={14}
                              className="absolute right-1 top-1"
                            />
                          )}
                          <PortfolioKittySvg
                            stroke={darkMode ? "#d8e1df" : "#353b38"}
                            fill="transparent"
                            fillOpacity={0}
                            strokeWidth={2.4}
                            costumes={[option.id]}
                            darkMode={darkMode}
                            className="h-16 w-16"
                          />
                          <span className="text-center">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {guideVisible && (
                <div
                  role="note"
                  aria-label="How to explore the field"
                  className={`mt-5 flex items-start gap-2 rounded-xl border border-stone-300 bg-white p-3 font-mono text-[12px] leading-5 dark:border-[#49636a] dark:bg-[#142022] ${mutedClass}`}
                >
                  <p className="min-w-0 flex-1">
                    Bigger means more money. Green is up, red is down. Scroll
                    any way to meet the rest.
                  </p>
                  <button
                    type="button"
                    onClick={onDismissGuide}
                    aria-label="Dismiss opening guidance"
                    className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full transition active:scale-95"
                  >
                    <X aria-hidden="true" size={16} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
