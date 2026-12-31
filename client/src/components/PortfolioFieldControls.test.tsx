import { createElement, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PortfolioFieldControls from "./PortfolioFieldControls";

describe("portfolio field controls", () => {
  it("renders the four compact field actions without Start", () => {
    const markup = renderToStaticMarkup(
      createElement(PortfolioFieldControls, {
        darkMode: false,
        drawerOpen: false,
        isWorldFit: false,
        legendOpen: false,
        litterboxRef: createRef<HTMLButtonElement>(),
        helpButtonRef: createRef<HTMLButtonElement>(),
        onToggleDrawer: () => undefined,
        onToggleSeeAll: () => undefined,
        onToggleTheme: () => undefined,
        onToggleHelp: () => undefined,
      })
    );

    expect(markup.match(/type="button"/g)).toHaveLength(4);
    expect(markup).toContain("Settings");
    expect(markup).toContain("See all");
    expect(markup).toContain("Dark");
    expect(markup).toContain("Guide");
    expect(markup).not.toContain("Start");
  });
});
