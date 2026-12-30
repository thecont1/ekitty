import PortfolioKittySvg from "@/components/PortfolioKittySvg";
import { formatCurrency, type PortfolioStats } from "@/lib/portfolio";
import { DEFAULT_MARKET_PROFILE, type MarketProfile } from "@shared/marketProfiles";
import type { RefObject } from "react";

type PortfolioHeaderProps = {
  stats: PortfolioStats;
  hasPortfolio: boolean;
  darkMode: boolean;
  marketProfile?: MarketProfile;
  onOpenPortfolio: () => void;
  onFind: () => void;
  findOpen: boolean;
  findButtonRef?: RefObject<HTMLButtonElement | null>;
};

export default function PortfolioHeader({ stats, hasPortfolio, darkMode, marketProfile = DEFAULT_MARKET_PROFILE, onOpenPortfolio, onFind, findOpen, findButtonRef }: PortfolioHeaderProps) {
  const positive = stats.totalUnrealizedPnl >= 0;
  const sign = positive ? "+" : "−";
  const pnlClass = positive
    ? darkMode ? "text-[#4ade80]" : "text-[#087548]"
    : darkMode ? "text-[#ff8a8a]" : "text-[#c52222]";
  // Neutral ink for the invested amount — plain stone in either theme.
  const investedClass = darkMode ? "text-stone-100" : "text-stone-900";

  return (
    <header id="ekitty-header" className={darkMode ? "dark fixed left-3 top-[max(12px,env(safe-area-inset-top))] z-[60] w-[min(288px,calc(100vw-24px))] rounded-2xl bg-[#101617] px-3 py-2.5 text-stone-100" : "fixed left-3 top-[max(12px,env(safe-area-inset-top))] z-[60] w-[min(288px,calc(100vw-24px))] rounded-2xl bg-[#faf9f5] px-3 py-2.5 text-stone-900"}>
      <div className="flex items-center gap-1.5">
        <PortfolioKittySvg stroke={darkMode ? "#ff8a8a" : "#c52222"} fill="transparent" fillOpacity={0} strokeWidth={2.5} className="h-11 w-11 shrink-0" />
        <h1 className="min-w-0 font-serif text-[18px] font-medium leading-none tracking-tight">ekitty purrrtfolio</h1>
      </div>
      {hasPortfolio && (
        <button
          type="button"
          onClick={onOpenPortfolio}
          className="mt-1.5 flex min-h-11 w-full flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5 rounded-lg px-1 pb-1 pt-0.5 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
          aria-label={`Invested ${formatCurrency(stats.totalInvestedValue, marketProfile)}. Net unrealized ${positive ? "profit" : "loss"} ${formatCurrency(Math.abs(stats.totalUnrealizedPnl), marketProfile)}, ${Math.abs(stats.totalUnrealizedPnlPercent).toFixed(2)} percent.`}
        >
          {/* The one line that matters: invested (neutral) + absolute P&L and
              percentage (both colour-coded by sign), centred under the
              logo + title. Tabular numerals keep the columns steady. */}
          <span className={`whitespace-nowrap font-mono text-[15px] font-semibold leading-none tabular-nums ${investedClass}`}>
            {formatCurrency(stats.totalInvestedValue, marketProfile)}
          </span>
          <span className={`whitespace-nowrap font-mono text-[13px] font-semibold leading-none tabular-nums ${pnlClass}`}>
            {sign}{formatCurrency(Math.abs(stats.totalUnrealizedPnl), marketProfile)}
          </span>
          <span className={`whitespace-nowrap font-mono text-[12px] font-medium leading-none tabular-nums opacity-80 ${pnlClass}`}>
            ({sign}{Math.abs(stats.totalUnrealizedPnlPercent).toFixed(2)}%)
          </span>
        </button>
      )}
      {hasPortfolio && (
        <button ref={findButtonRef} type="button" onClick={onFind} aria-label="Find" aria-expanded={findOpen} aria-controls="holding-search" className="mt-2 min-h-11 w-full rounded-lg border border-current px-3 font-mono text-[12px] font-semibold transition active:scale-[.98] md:hidden">
          Find
        </button>
      )}
    </header>
  );
}
