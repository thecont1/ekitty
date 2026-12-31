import { useState, type RefObject } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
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
  costumeOptions: Array<{ id: CostumeId; label: string; count: number; present: boolean; description: string }>;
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
      data-summary-collapsed={summaryCollapsed || undefined}
      className={`portfolio-header fixed left-3 top-[max(12px,env(safe-area-inset-top))] z-[60] max-h-[calc(100dvh-24px)] w-[min(360px,calc(100vw-24px))] overflow-y-auto rounded-2xl border shadow-[0_18px_46px_-32px_rgba(41,37,36,.55)] ${summaryCollapsed ? "px-3 py-2" : "px-4 py-3"} ${darkMode ? "dark " : ""}${panelClass}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-serif text-[18px] font-medium leading-none tracking-tight">
            ekitty purrrtfolio
          </p>
          <p className={`mt-1 font-mono text-[12px] leading-4 ${mutedClass}`}>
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
            className="grid min-h-11 min-w-11 place-items-center rounded-lg border border-current transition active:scale-[.98]"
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
            : "mt-2 font-serif text-[clamp(28px,3vw,36px)] font-medium leading-[1.05] tracking-[-0.03em] md:mt-3"
        }
      >
        <span className="block">
          {hasPortfolio ? headline : "Portfolio field"}
        </span>{" "}
        {hasPortfolio && (
          <span className="block">{gainCount} in the green.</span>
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
            <dl className="mt-1 flex flex-col gap-1 font-mono text-[13px] leading-5 tabular-nums md:mt-2">
              <div>
                <dt className="sr-only">Invested</dt>
                <dd>
                  {formatCurrency(stats.totalInvestedValue, marketProfile)}{" "}
                  invested
                </dd>
              </div>
              <div>
                <dt className="sr-only">Unrealized profit or loss</dt>
                <dd className={pnlClass}>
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
              className="mt-2 grid grid-cols-2 gap-1 rounded-xl border border-stone-300 bg-white p-1 dark:border-[#49636a] dark:bg-[#142022] md:mt-3"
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
                  className={`min-h-11 rounded-lg px-2 py-2 font-mono text-[12px] font-semibold transition ${
                    viewMode === mode
                      ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
                      : mutedClass
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <p
              className={`mt-1 font-mono text-[12px] leading-4 ${mutedClass} md:mt-2`}
            >
              {freshness}
            </p>

            <div
              id="portfolio-review"
              className={`${reviewOpen ? "block" : "hidden"} md:block`}
            >
              {questions.length > 0 && (
                <div
                  role="group"
                  aria-label="Portfolio questions"
                  className="mt-3 flex flex-wrap gap-2"
                >
                  {questions.map(question => (
                    <button
                      key={question.id}
                      type="button"
                      aria-pressed={activeQuestion === question.id}
                      onClick={() => onQuestionToggle(question.id)}
                      className={`min-h-11 rounded-full border px-3 py-2 font-mono text-[12px]! leading-4! transition active:scale-[.98] ${
                        activeQuestion === question.id
                          ? "border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900"
                          : darkMode
                            ? "border-[#607d85] text-stone-100"
                            : "border-stone-400 text-stone-800"
                      }`}
                    >
                      {question.label}{" "}
                      <span className="tabular-nums">{question.count}</span>
                    </button>
                  ))}
                </div>
              )}

              <p
                data-filter-status
                className={`mt-2 font-mono text-[12px] leading-4 ${mutedClass}`}
              >
                {filterStatus}
              </p>

              {costumeOptions.length > 0 && (
                <section
                  aria-labelledby="portfolio-costume-filters-title"
                  className="mt-3"
                >
                  <h3
                    id="portfolio-costume-filters-title"
                    className={`font-mono text-[12px] uppercase tracking-[.12em] ${mutedClass}`}
                  >
                    Costume filters
                  </h3>
                  <div
                    role="group"
                    aria-label="Costume filters"
                    className="mt-1 flex flex-wrap justify-center gap-x-1 gap-y-2"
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
                          className={`flex w-[88px] flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 font-mono text-[10px]! leading-3! transition active:scale-[.98] ${
                            active
                              ? "bg-[#D8AE37]/20 text-stone-900 shadow-[0_2px_0_0_#D8AE37] dark:bg-[#D8AE37]/20 dark:text-[#f7e7ad]"
                              : option.present
                                ? darkMode
                                  ? "text-stone-300"
                                  : "text-stone-700"
                                : "opacity-40 grayscale"
                          }`}
                        >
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
                </section>
              )}

              {guideVisible && (
                <div
                  role="note"
                  aria-label="How to explore the field"
                  className={`mt-3 flex items-start gap-2 border-t pt-3 font-mono text-[12px] leading-5 ${mutedClass} ${darkMode ? "border-[#49636a]" : "border-stone-300"}`}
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

            <div className="mt-2 grid grid-cols-2 gap-2 md:hidden">
              <button
                type="button"
                onClick={() => setReviewOpen(current => !current)}
                aria-expanded={reviewOpen}
                aria-controls="portfolio-review"
                className="min-h-11 rounded-lg border border-current px-3 font-mono text-[12px] font-semibold transition active:scale-[.98]"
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
                className="min-h-11 rounded-lg border border-current px-3 font-mono text-[12px] font-semibold transition active:scale-[.98]"
              >
                Find
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
