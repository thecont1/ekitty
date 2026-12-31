import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PortfolioLegend from "./PortfolioLegend";
import type { CostumeId, PortfolioView } from "@/lib/portfolioCostumes";

describe("PortfolioLegend copy", () => {
  const presentCostumes = new Set<CostumeId>([
    "wounded",
    "strutting",
    "parachute",
    "rocket",
    "veteran",
    "patchwork",
    "basket",
  ]);

  const renderLegend = (
    viewMode: PortfolioView = "holdings",
    showCostumes = true
  ) =>
    renderToStaticMarkup(
      createElement(PortfolioLegend, {
        darkMode: false,
        onClose: () => undefined,
        visualLens: "portfolio-impact",
        viewMode,
        showCostumes,
        onShowCostumesChange: () => undefined,
        presentCostumes,
      })
    );

  it("states that the dashed loss ring depends on the emphasis-halo toggle", () => {
    const markup = renderLegend();

    expect(markup).toContain("Dashed ring on loss cats");
    expect(markup).toContain("shown when emphasis halos are on");
  });

  it("explains the violet day line and minimum cat size", () => {
    const markup = renderLegend();
    expect(markup).toContain("violet day line");
    expect(markup).toContain(
      "price moved at least 2% since the previous close"
    );
    expect(markup).toContain("Smallest kitties are drawn at a minimum size.");
  });

  it("documents the Bangers and ±5% previous-close filters", () => {
    const markup = renderLegend();
    expect(markup).toContain("Bangers");
    expect(markup).toContain("Return above 30%.");
    expect(markup).toContain("±5% today");
    expect(markup).toContain(
      "Verified previous-close move of at least 5% in one trading day."
    );
  });

  it("documents all three return-based expressions and the restrained reaction", () => {
    const markup = renderLegend();
    expect(markup).toContain("Expressions");
    expect(markup).toContain('data-expression="content"');
    expect(markup).toContain('data-expression="neutral"');
    expect(markup).toContain('data-expression="worried"');
    expect(markup).toContain("Gain above 1%.");
    expect(markup).toContain(
      "Return within 1% of break-even, or no valid return."
    );
    expect(markup).toContain("Loss below −1%.");
    expect(markup).toContain("one blink and paw dip");
  });

  it("keeps the costume library visible with its switch", () => {
    const markup = renderLegend();
    expect(markup).not.toContain('aria-controls="portfolio-costume-library"');
    expect(markup).not.toContain('aria-expanded="false"');
    expect(markup).toContain("Costume Library");
    expect(markup).toContain('role="switch"');
    expect(markup).toContain('aria-checked="true"');
    expect(markup).toContain('aria-label="Show costumes"');
    expect(markup).toContain("M16 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0");
    expect(markup).toContain(
      "One main costume, in this priority order; the ETF basket may join it. Gold collars remain tax flags."
    );
  });

  it("renders the supplied left-knob artwork while costumes are off", () => {
    const markup = renderLegend("holdings", false);
    expect(markup).toContain('aria-checked="false"');
    expect(markup).toContain("M8 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0");
    expect(markup).not.toContain("Costume Library · off");
  });

  it("Group view lists only holdings-scoped costumes — no Firefighter", () => {
    const markup = renderLegend("holdings");
    expect(markup).toContain("Wounded");
    expect(markup).toContain("Monopoly");
    expect(markup).toContain("Patchwork");
    expect(markup).toContain(
      "Top hat + green coat · at least 20% of portfolio current value."
    );
    expect(markup).toContain("Firefighter");
    expect(markup).toContain("Not available in this view");
    expect(markup).toContain("opacity-40");
  });

  it("carries the Mr. Bungles disclosure and advice disclaimer", () => {
    const markup = renderLegend();
    expect(markup).toContain(
      "Focus, hover, or tap Mr. Bungles to read his privacy notice. The first click only confirms it; the next click sends a small portfolio digest to your connected AI provider. No conversation is opened."
    );
    expect(markup).toContain(
      "AI commentary is not personal financial advice; verify decisions with a qualified adviser."
    );
    expect(markup).toContain('href="/privacy"');
    expect(markup).toContain("© 2026 Mahesh Shantaram /");
    expect(markup).toContain('href="https://thecontrarian.in"');
  });

  it("Transactions view lists only purchase-scoped costumes — no Monopoly or Patchwork", () => {
    const markup = renderLegend("transactions");
    expect(markup).toContain("Firefighter");
    expect(markup).toContain(
      "Fire jacket · this purchase used at least 10% of invested capital."
    );
    expect(markup).toContain("Monopoly");
    expect(markup).toContain("Patchwork");
    expect(markup).toContain("Not available in this view");
    expect(markup).toContain("opacity-40");
    expect(markup).toContain(
      "Each kitty is one purchase. Higher means more gained, lower means more lost, within that month. Gains appear above the zero line and losses below it."
    );
    expect(markup).toContain("purchases without a date sit in No date");
  });

  it("shares the header overlay column and carries the enlarged readable scale", () => {
    const holdings = renderLegend("holdings");
    const transactions = renderLegend("transactions");
    for (const markup of [holdings, transactions]) {
      expect(markup).toContain("portfolio-overlay-column");
      expect(markup).toContain("text-xl");
      expect(markup).toContain("text-[13px]");
      expect(markup).toContain("grid-cols-[96px_minmax(0,1fr)]");
      expect(markup).toContain("h-[96px] w-[96px]");
      expect(markup).toContain("text-[14px]");
    }
  });

  it("groups the pane into named, keyboard-scrollable sections", () => {
    const markup = renderLegend();
    expect(markup).toContain('tabindex="0"');
    for (const [id, label] of [
      ["help-active-lens-title", "Portfolio impact"],
      ["help-marks-title", "Marks &amp; signals"],
      ["help-filters-title", "Review filters"],
      ["help-expressions-title", "Expressions"],
      ["help-costumes-title", "Costume Library"],
      ["help-privacy-title", "Privacy &amp; advice"],
    ]) {
      expect(markup).toContain(`aria-labelledby="${id}"`);
      expect(markup).toContain(`id="${id}"`);
      expect(markup).toContain(label);
    }
  });
});
