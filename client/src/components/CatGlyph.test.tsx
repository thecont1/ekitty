import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CatGlyph } from "./CatGlyph";
import type { PortfolioPoint } from "@/lib/portfolio";

function point(pnlPercent: number): PortfolioPoint {
  return {
    id: `point-${pnlPercent}`,
    company: "Example",
    qty: 1,
    avgPrice: 100,
    currentPrice: 100 + pnlPercent,
    investedValue: 100,
    currentValue: 100 + pnlPercent,
    pnl: pnlPercent,
    pnlPercent,
    lots: [],
    taxSensitive: false,
    isETF: false,
  };
}

function render(pnlPercent: number, taxSensitive = false) {
  return renderToStaticMarkup(
    createElement(CatGlyph, {
      point: { ...point(pnlPercent), taxSensitive },
      size: 100,
      stroke: 2.4,
      pigment: {
        fill: "transparent",
        ink: "#353b38",
        fillOpacity: 0,
        direction: "neutral",
      },
      emphasis: { haloWidth: 0, haloOpacity: 0, symbol: "·" },
      bobDuration: 3,
      visualLens: "portfolio-impact",
      focused: false,
      frozen: true,
      searchHidden: false,
      searchTerm: "",
      searchMatch: false,
      showBadges: false,
      showHalos: false,
      darkMode: false,
      onHover: () => undefined,
      onLeave: () => undefined,
      onClick: () => undefined,
    })
  );
}

describe("cat expressions", () => {
  it("renders the derived expression on the button, SVG, and accessible name", () => {
    const content = render(2);
    const neutral = render(0);
    const worried = render(-2);

    expect(content).toContain('data-expression="content"');
    expect(content).toContain('data-face="content"');
    expect(content).toContain("content expression");

    expect(neutral).toContain('data-expression="neutral"');
    expect(neutral).toContain('data-face="neutral"');
    expect(neutral).toContain("neutral expression");

    expect(worried).toContain('data-expression="worried"');
    expect(worried).toContain('data-face="worried"');
    expect(worried).toContain("worried expression");
  });

  it("keeps every face path in the cat-face line style", () => {
    [render(2), render(0), render(-2)].forEach(markup => {
      const faceGroups = Array.from(
        markup.matchAll(/<g\b[^>]*\bdata-face="[^"]+"[^>]*>([\s\S]*?)<\/g>/g)
      );
      expect(faceGroups).toHaveLength(1);
      const facePaths = Array.from(faceGroups[0][1].matchAll(/<path\b[^>]*>/g));
      expect(facePaths).toHaveLength(3);
      facePaths.forEach(([path]) => expect(path).toContain('class="cat-face"'));
      expect(markup).not.toContain("<image");
      expect(markup).not.toContain("<text");
    });
  });

  it("centers the tax medallion on the cat holder", () => {
    const markup = render(0, true);
    expect(markup).toContain("bg-[#D8AE37]");
    expect(markup).toContain("data-tax-medallion");
    expect(markup).toContain("left-[47.77%] top-[58.25%]");
    expect(markup).toContain("-translate-x-1/2 -translate-y-1/2");
  });
});
