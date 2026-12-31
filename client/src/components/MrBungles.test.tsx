import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MrBungles from "./MrBungles";
import {
  buildMrBunglesDigest,
  type MrBunglesScope,
} from "@/lib/mrBunglesDigest";
import {
  asHoldingPoints,
  asTransactionPoints,
  type PortfolioLot,
} from "@/lib/portfolio";
import type { PortfolioView } from "@/lib/portfolioCostumes";

const lots: PortfolioLot[] = [
  {
    id: "a1",
    company: "Alpha",
    buy_qty: 2,
    avg_price: 100,
    current_price: 120,
    prev_close_price: 100,
    buy_date: "2020-01-01",
  },
  {
    id: "a2",
    company: "Alpha",
    buy_qty: 1,
    avg_price: 100,
    current_price: 60,
    buy_date: "2020-01-01",
  },
  {
    id: "b1",
    company: "Beta",
    buy_qty: 1,
    avg_price: 50,
    current_price: 50,
    prev_close_price: 50,
  },
];
const scope: MrBunglesScope = {
  instrumentFilter: "all",
  taxFilter: "all",
  query: "",
};

const render = (viewMode: PortfolioView = "holdings", empty = false) => {
  const points = empty
    ? []
    : viewMode === "holdings"
      ? asHoldingPoints(lots)
      : asTransactionPoints(lots);
  return renderToStaticMarkup(
    createElement(MrBungles, {
      digest: buildMrBunglesDigest(points, viewMode, "portfolio-impact", scope),
      viewMode,
      darkMode: false,
      frozen: false,
      settings: null,
      onShowMe: () => undefined,
      onSpeak: () => undefined,
    })
  );
};

describe("Mr. Bungles trigger", () => {
  it("renders a real button with the full transmission-notice aria label per view", () => {
    const holdings = render("holdings");
    expect(holdings).toContain("<button");
    expect(holdings).toContain('type="button"');
    expect(holdings).toContain(
      "Ask Mr. Bungles, the Glass Kitty, to point to one holding."
    );
    expect(render("transactions")).toContain(
      "Ask Mr. Bungles, the Glass Kitty, to point to one purchase."
    );
    expect(holdings).toContain('aria-disabled="false"');
    expect(holdings).not.toMatch(/<button[^>]*\sdisabled=/);
    expect(holdings).toContain('aria-controls="mr-bungles-utterance"');
    expect(holdings).toContain('aria-expanded="false"');
    expect(holdings).not.toContain('aria-haspopup="dialog"');
    expect(holdings).not.toContain('id="mr-bungles-setup"');
  });

  it("stays findable and operable when there is nothing to point to", () => {
    const markup = render("holdings", true);
    expect(markup).toContain('aria-disabled="false"');
    expect(markup).toContain("<button");
    expect(markup).toContain('data-empty="true"');
  });

  it("keeps the glass kitty on the real 192x192 silhouette with its own material", () => {
    const markup = render();
    expect(markup).toContain('viewBox="0 0 192 192"');
    expect(markup).toContain("M121.48,93.28");
    expect(markup).toContain("mr-bungles-glass");
    expect(markup).toContain("linearGradient");
    expect(markup).toContain("#c78ca1");
  });

  it("sizes the trigger responsively above the phone control bar", () => {
    const markup = render();
    expect(markup).toContain("h-24 w-24");
    expect(markup).toContain("md:h-28 md:w-28");
    expect(markup).toContain("lg:h-32 lg:w-32");
    expect(markup).toContain("h-16 w-14");
    expect(markup).toContain("md:h-20 md:w-[68px]");
    expect(markup).toContain("lg:h-24 lg:w-[84px]");
    expect(markup).toContain("rounded-full");
    expect(markup).toContain("border-0 bg-transparent");
    expect(markup).toContain("mr-bungles-trigger");
    expect(markup).not.toContain(
      "shadow-[0_0_30px_18px_rgba(255,255,255,0.88)]"
    );
    expect(markup).not.toContain("0_0_0_1px_rgba(84,113,122,0.12)");
    expect(markup).toContain("text-[12px]");
    expect(markup).not.toContain("text-[10px]");
    expect(markup).toContain('data-ornament="glass-halo"');
    expect(markup).toContain('data-ornament="pink-horns"');
    expect(markup).toContain("#ff1493");
    expect(markup).not.toContain('fill="#D8AE37"');
  });

  it("keeps the mirrored glass kitty without a blue mirror or glass surface", () => {
    const markup = render();
    expect(markup).not.toContain('data-ornament="blue-mirror"');
    expect(markup).not.toContain("mr-bungles-glass-surface");
    expect(markup).toContain('data-art-mirrored="true"');
    expect(markup.match(/scaleX\(-1\)/g)).toHaveLength(1);
    expect(markup).toContain('data-ornament="glass-halo"');
    expect(markup).toContain('data-ornament="pink-horns"');
    expect(markup).not.toContain('fill="#D8AE37"');
    expect(markup).not.toContain('stopColor="#D8AE37"');
    const label = markup.slice(markup.lastIndexOf("Mr. Bungles</span>") - 220);
    expect(label).not.toContain("scaleX");
  });

  it("keeps persistent polite status regions outside the hidden utterance panel", () => {
    const markup = render();
    expect(markup.match(/role="status"/g)).toHaveLength(1);
    expect(markup).toContain(
      'class="sr-only" role="status" aria-live="polite" aria-atomic="true"'
    );
    const utterance = markup.slice(
      markup.indexOf('id="mr-bungles-utterance"'),
      markup.indexOf("</div>", markup.indexOf('id="mr-bungles-utterance"'))
    );
    expect(utterance).not.toContain('role="status"');
    expect(markup).not.toContain('id="mr-bungles-base-url"');
    expect(markup).not.toContain('id="mr-bungles-model"');
    expect(markup).not.toContain('id="mr-bungles-api-key"');
    expect(markup).not.toContain('type="password"');
  });

  it("keeps the privacy notice hidden until interaction and states that clicking sends the digest", () => {
    const markup = render();
    expect(markup).toContain('data-mr-bungles-notice="true"');
    expect(markup).toContain('id="mr-bungles-privacy-notice"');
    expect(markup).toContain('aria-describedby="mr-bungles-privacy-summary"');
    expect(markup).toContain('id="mr-bungles-privacy-summary"');
    expect(markup).toContain("when you click him.");
    expect(markup).toContain(
      "Click to send a small portfolio digest to the configured AI provider and ask Mr. Bungles for one grounded directive."
    );
    expect(markup).toContain('href="/privacy"');
    const noticeTag = markup.match(
      /<div[^>]*id="mr-bungles-privacy-notice"[^>]*>/
    )?.[0];
    expect(noticeTag).toContain('hidden=""');
  });

  it("speaks no disclaimer or retired signature in the utterance region", () => {
    const markup = render();
    expect(markup).not.toContain("points; you decide");
    expect(markup).not.toContain("not personal financial advice");
    expect(markup).not.toContain("not financial advice");
  });
});
