import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_MARKET_PROFILE } from "@shared/marketProfiles";
import { describe, expect, it } from "vitest";
import PortfolioHeader from "./PortfolioHeader";
import type { PortfolioStats } from "@/lib/portfolio";

const stats: PortfolioStats = {
  totalInvestedValue: 1_000,
  totalCurrentValue: 900,
  totalUnrealizedPnl: -100,
  totalUnrealizedPnlPercent: -10,
  lotDeltas: [],
  companyDeltas: [],
};

function render(
  overrides: Partial<Parameters<typeof PortfolioHeader>[0]> = {}
) {
  return renderToStaticMarkup(
    createElement(PortfolioHeader, {
      stats,
      headline: "2 kitties.",
      gainCount: 1,
      hasPortfolio: true,
      darkMode: false,
      marketProfile: DEFAULT_MARKET_PROFILE,
      viewMode: "holdings",
      onViewModeChange: () => undefined,
      dataSource: "demo",
      pricesAsOf: "2026-12-30",
      importedAt: null,
      onImportFile: () => undefined,
      questions: [
        { id: "deep-losses", label: "Deep losses", count: 1 },
        { id: "bangers", label: "Bangers", count: 2 },
        { id: "moved-five-percent", label: "Moved ±5% day", count: 3 },
        { id: "tax-review", label: "Tax review", count: 3 },
      ],
      activeQuestion: null,
      onQuestionToggle: () => undefined,
      guideVisible: true,
      onDismissGuide: () => undefined,
      onFind: () => undefined,
      findOpen: false,
      ...overrides,
    })
  );
}

describe("portfolio header", () => {
  it("leads with the factual headline, totals, view switch, and demo provenance", () => {
    const markup = render();
    expect(markup).toContain("<h1");
    expect(markup).toContain('class="block">2 kitties.</span>');
    expect(markup).toContain('class="block">1 in the green.</span>');
    expect(markup).toContain("₹1,000 invested");
    expect(markup).toContain("−₹100 (−10.00%)");
    expect(markup).toContain("Demo portfolio");
    expect(markup).toContain("Prices as of 30 Dec 2026");
    expect(markup).toContain("Use my CSV");
    expect(markup).toContain("Stays in this browser");
    expect(markup).toContain('aria-label="Portfolio view"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain("Transactions");
  });

  it("shows counted questions and the dismissible one-line guide", () => {
    const markup = render({ activeQuestion: "deep-losses" });
    expect(markup).toContain("Deep losses");
    expect(markup).toContain("Bangers");
    expect(markup).toContain("Moved ±5% day");
    expect(markup).toContain("Tax review");
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain(
      "Bigger means more money. Green is up, red is down."
    );
    expect(markup).toContain("Dismiss opening guidance");
  });

  it("exposes a retractable summary control", () => {
    const markup = render();
    expect(markup).toContain('aria-controls="portfolio-summary"');
    expect(markup).toContain('aria-expanded="true"');
    expect(markup).toContain("Collapse portfolio summary");
    expect(markup).toContain('id="portfolio-summary"');
  });

  it("never presents an import date as a price date", () => {
    const markup = render({
      dataSource: "imported",
      pricesAsOf: null,
      importedAt: "2026-12-29T10:00:00.000Z",
    });
    expect(markup).toContain("Your portfolio");
    expect(markup).toContain("Imported");
    expect(markup).toContain("Price date not supplied");
    expect(markup).not.toContain("Prices as of");
  });

  it("hides view-dependent content before a portfolio is available", () => {
    const markup = render({
      hasPortfolio: false,
      questions: [],
      guideVisible: false,
    });
    expect(markup).toContain("<h1");
    expect(markup).toContain("Portfolio field");
    expect(markup).not.toContain('aria-label="Portfolio view"');
    expect(markup).toContain("Use my CSV");
    expect(markup).toContain('tabindex="-1" aria-hidden="true"');
  });
});
