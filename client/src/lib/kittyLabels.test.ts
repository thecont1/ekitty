import { describe, expect, it } from "vitest";
import { DEFAULT_MARKET_PROFILE } from "@shared/marketProfiles";
import { asHoldingPoints, parsePortfolioCsv } from "./portfolio";
import {
  formatKittyDayMove,
  formatKittyReturn,
  measureKittyLabels,
  wrapKittyName,
} from "./kittyLabels";

function holding(csv: string) {
  return asHoldingPoints(parsePortfolioCsv(csv).records)[0];
}

describe("kitty labels", () => {
  it("wraps full names on word boundaries into at most two lines", () => {
    const lines = wrapKittyName(
      "One Two Three Four",
      70,
      text => text.length * 7
    );
    expect(lines).toHaveLength(2);
    expect(lines.join(" ")).toBe("One Two Three Four");
  });

  it("never cuts off an unbreakable name", () => {
    const name = "Supercalifragilisticexpialidocious";
    expect(wrapKittyName(name, 40, text => text.length * 7)).toEqual([name]);
  });

  it("shows zero cost instead of a percentage when cost is zero", () => {
    const point = holding(
      "company,buy_qty,avg_price,current_price\nZero,1,0,0"
    );
    expect(formatKittyReturn(point, DEFAULT_MARKET_PROFILE)).toBe("₹0 cost");
  });

  it("shows a directional day line only at the two-percent threshold", () => {
    const up = holding(
      "company,buy_qty,avg_price,current_price,prev_close_price\nMover,1,100,105,100"
    );
    const quiet = holding(
      "company,buy_qty,avg_price,current_price,prev_close_price\nQuiet,1,100,101,100"
    );
    const unknown = holding(
      "company,buy_qty,avg_price,current_price\nUnknown,1,100,101"
    );
    expect(formatKittyDayMove(up)).toBe("↑ 5.0% day");
    expect(formatKittyDayMove(quiet)).toBeUndefined();
    expect(formatKittyDayMove(unknown)).toBeUndefined();
  });

  it("reserves fallback label height when canvas measurement is unavailable", () => {
    const point = holding(
      "company,buy_qty,avg_price,current_price,prev_close_price\nA Very Long ETF Company Name,1,100,105,100"
    );
    const documentRef = {
      createElement: () => ({ getContext: () => null }),
    } as unknown as Document;
    const label = measureKittyLabels(
      [point],
      DEFAULT_MARKET_PROFILE,
      60,
      documentRef
    )[point.id];

    expect(label.lines.join(" ")).toBe(point.company);
    expect(label.lines).toHaveLength(2);
    expect(label.dayMoveText).toBe("↑ 5.0% day");
    expect(label.height).toBe(68);
  });
});
