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
      questions: [
        { id: "deep-losses", label: "Deep losses", count: 1 },
        { id: "bangers", label: "Bangers", count: 2 },
        { id: "moved-five-percent", label: "±5% today", count: 3 },
        { id: "tax-review", label: "Tax review", count: 3 },
      ],
      activeQuestion: null,
      onQuestionToggle: () => undefined,
      costumeOptions: [],
      activeCostumes: [],
      onCostumeToggle: () => undefined,
      filterStatus: "Showing all 2 kitties.",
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
    expect(markup).toContain("1 in the green.</span>");
    expect(markup).toContain("₹1,000");
    expect(markup).toContain("−₹100 (−10.00%)");
    expect(markup).toContain("Demo portfolio");
    expect(markup).toContain("Prices as of 30 Dec 2026");
    expect(markup).not.toContain("Use my CSV");
    expect(markup).not.toContain("Stays in this browser");
    expect(markup).toContain('aria-label="Portfolio view"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain("Transactions");
    +expect(markup).toContain("lucide lucide-check");
  });

  it("shows counted questions and the dismissible one-line guide", () => {
    const markup = render({ activeQuestion: "deep-losses" });
    expect(markup).toContain("Deep losses");
    expect(markup).toContain("Bangers");
    expect(markup).toContain("±5% today");
    expect(markup).toContain("Tax review");
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain(
      "Bigger means more money. Green is up, red is down."
    );
    expect(markup).toContain("Dismiss opening guidance");
  });

  it("shows persistent filter feedback and multi-select costume filters", () => {
    const markup = render({
      activeQuestion: "bangers",
      filterStatus:
        "Bangers + Wounded · 1 of 2 kitties highlighted; all remain in the field.",
      costumeOptions: [
        {
          id: "wounded",
          label: "Wounded",
          count: 1,
          present: true,
          description: "Bandage · blended loss of at least 25%.",
        },
        {
          id: "rocket",
          label: "Rocket",
          count: 1,
          present: false,
          description:
            "Rocket pack · holding up at least 2% from the supplied previous close; every lot covered.",
        },
      ],
      activeCostumes: ["wounded"],
    });

    expect(markup).toContain("data-filter-status");
    expect(markup).toContain(
      "Bangers + Wounded · 1 of 2 kitties highlighted; all remain in the field."
    );
    expect(markup).toContain(
      'aria-labelledby="portfolio-costume-filters-title"'
    );
    expect(markup).toContain('aria-label="Wounded, 1 kitty"');
    expect(markup).toContain('aria-label="Rocket, 1 kitty"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain('aria-pressed="false"');
    expect(markup).toContain("grid grid-cols-3");
    expect(markup).toContain("h-16 w-16");
    expect(markup).toContain("text-[12px]");
    expect(markup).toContain("bg-[#f3ead0]");
    expect(markup).toContain('title="Bandage · blended loss of at least 25%."');
    expect(markup).toContain(
      'title="Rocket pack · holding up at least 2% from the supplied previous close; every lot covered."'
    );
    expect(markup).toContain("disabled");
    const costumeFilters =
      markup.match(
        /<div[^>]*aria-labelledby="portfolio-costume-filters-title"[^>]*>([\s\S]*?)<\/div>/
      )?.[1] ?? "";
    expect(costumeFilters).not.toContain("border-stone-900");
  });

  it("exposes a retractable summary control", () => {
    const markup = render();
    expect(markup).toContain('tabindex="0"');
    expect(markup).toContain('aria-controls="portfolio-summary"');
    expect(markup).toContain('aria-expanded="true"');
    expect(markup).toContain("Collapse portfolio summary");
    expect(markup).toContain('id="portfolio-summary"');
  });

  it("places the mobile review trigger before the content it reveals", () => {
    const markup = render({ activeQuestion: "deep-losses" });
    expect(markup.indexOf('aria-controls="portfolio-review"')).toBeLessThan(
      markup.indexOf('id="portfolio-review"')
    );
    expect(markup).toContain("lucide lucide-check");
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
    expect(markup).not.toContain("Use my CSV");
    expect(markup).not.toContain('type="file"');
  });
});
