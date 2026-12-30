import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { asHoldingPoints, parsePortfolioCsv } from "./portfolio";
import { deriveHoldingVisuals } from "./portfolioVisuals";
import {
  catSize,
  centerCatScroll,
  getHoldingsFieldOptions,
  getTimelineFieldOptions,
  packField,
  packTimeline,
  type PackItem,
  type PackedCat,
} from "./packField";

const csvPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../public/data/portfolio.csv"
);
const records = parsePortfolioCsv(readFileSync(csvPath, "utf8")).records;
const holdings = asHoldingPoints(records);
const visuals = deriveHoldingVisuals(holdings, "portfolio-impact");

function realItems(viewportWidth: number): PackItem[] {
  return visuals.map(holding => ({
    id: holding.id,
    weight: holding.visuals.sizeRaw,
    labelWidth: viewportWidth < 640 ? 160 : 190,
    labelHeight: 68,
  }));
}

function overlappingPairs(cats: PackedCat[]) {
  const pairs: string[] = [];
  for (let left = 0; left < cats.length; left += 1) {
    for (let right = left + 1; right < cats.length; right += 1) {
      const a = cats[left].box;
      const b = cats[right].box;
      if (
        a.left < b.right &&
        a.right > b.left &&
        a.top < b.bottom &&
        a.bottom > b.top
      ) {
        pairs.push(`${cats[left].id} / ${cats[right].id}`);
      }
    }
  }
  return pairs;
}

function expectFiniteCats(cats: PackedCat[]) {
  cats.forEach(cat => {
    [
      cat.x,
      cat.y,
      cat.size,
      cat.box.left,
      cat.box.top,
      cat.box.right,
      cat.box.bottom,
    ].forEach(value => {
      expect(Number.isFinite(value)).toBe(true);
    });
  });
}

describe("packField Holdings", () => {
  it("uses the agreed desktop and phone options", () => {
    expect(getHoldingsFieldOptions(1440)).toEqual({
      minSize: 64,
      maxSize: 300,
      gap: 14,
      aspect: 1.6,
      margin: { left: 48, right: 48, top: 168, bottom: 120 },
    });
    expect(getHoldingsFieldOptions(390)).toEqual({
      minSize: 56,
      maxSize: 190,
      gap: 10,
      aspect: 0.75,
      margin: { left: 24, right: 24, top: 150, bottom: 150 },
    });
  });

  it.each([1280, 1440, 1920, 390])(
    "places every real holding without overlap at %ipx",
    viewportWidth => {
      const viewportHeight =
        viewportWidth === 390
          ? 844
          : viewportWidth === 1280
            ? 720
            : viewportWidth === 1920
              ? 1080
              : 900;
      const options = getHoldingsFieldOptions(viewportWidth);
      const result = packField(realItems(viewportWidth), options);

      expect(result.cats).toHaveLength(holdings.length);
      expect(overlappingPairs(result.cats)).toEqual([]);
      expectFiniteCats(result.cats);
      expect(result.width).toBeGreaterThan(0);
      expect(result.height).toBeGreaterThan(0);

      result.cats.forEach(cat => {
        expect(cat.box.top).toBeGreaterThanOrEqual(options.margin.top);
        expect(result.height - cat.box.bottom).toBeGreaterThanOrEqual(
          options.margin.bottom
        );
        expect(cat.box.left).toBeGreaterThanOrEqual(options.margin.left);
        expect(result.width - cat.box.right).toBeGreaterThanOrEqual(
          options.margin.right
        );
      });

      const largest = [...result.cats].sort((a, b) => b.size - a.size)[0];
      const requested = centerCatScroll(largest, viewportWidth, viewportHeight);
      const scroll = {
        left: Math.min(
          requested.left,
          Math.max(0, result.width - viewportWidth)
        ),
        top: Math.min(
          requested.top,
          Math.max(0, result.height - viewportHeight)
        ),
      };
      expect(largest.box.left).toBeGreaterThanOrEqual(scroll.left);
      expect(largest.box.right).toBeLessThanOrEqual(
        scroll.left + viewportWidth
      );
      expect(largest.box.top).toBeGreaterThanOrEqual(scroll.top);
      expect(largest.box.bottom).toBeLessThanOrEqual(
        scroll.top + viewportHeight
      );
    }
  );

  it("is deterministic for identical input", () => {
    const items = realItems(1440);
    const options = getHoldingsFieldOptions(1440);
    expect(packField(items, options)).toEqual(packField(items, options));
  });

  it("keeps area proportional to weight above the minimum size", () => {
    const options = getHoldingsFieldOptions(1440);
    const large = catSize(10_000, 10_000, options);
    const small = catSize(2_500, 10_000, options);
    expect(large).toBe(300);
    expect(small).toBe(150);
    expect((large * large) / (small * small)).toBeCloseTo(4, 5);
  });

  it.each([
    { name: "empty", weights: [] },
    { name: "one", weights: [100] },
    { name: "five", weights: [1, 2, 3, 4, 5] },
    { name: "equal weights", weights: [50, 50, 50, 50, 50] },
    { name: "one dominant holding", weights: [100_000, 1, 1, 1, 1] },
    { name: "all-zero weights", weights: [0, 0, 0, 0, 0] },
  ])("handles $name without NaN or missing cats", ({ weights }) => {
    const items = weights.map((weight, index) => ({
      id: `cat-${index}`,
      weight,
      labelWidth: 120,
      labelHeight: 34,
    }));
    const result = packField(items, getHoldingsFieldOptions(1440));
    expect(result.cats.map(cat => cat.id).sort()).toEqual(
      items.map(item => item.id).sort()
    );
    expectFiniteCats(result.cats);
    expect(overlappingPairs(result.cats)).toEqual([]);
  });

  it("packs 200 holdings without overlap", () => {
    const items = Array.from({ length: 200 }, (_, index) => ({
      id: `cat-${index}`,
      weight: (index % 19) + 1,
      labelWidth: 120,
      labelHeight: 34,
    }));
    const result = packField(items, getHoldingsFieldOptions(1440));
    expect(result.cats).toHaveLength(200);
    expect(overlappingPairs(result.cats)).toEqual([]);
    expectFiniteCats(result.cats);
  }, 20_000);
});

describe("packTimeline smoke coverage", () => {
  it("keeps gains above the line, losses below, and empty months visible", () => {
    const result = packTimeline(
      [
        {
          id: "gain",
          weight: 100,
          labelWidth: 80,
          labelHeight: 34,
          month: 1,
          pnl: 20,
        },
        {
          id: "loss",
          weight: 50,
          labelWidth: 80,
          labelHeight: 34,
          month: 1,
          pnl: -10,
        },
        {
          id: "later",
          weight: 75,
          labelWidth: 80,
          labelHeight: 34,
          month: 3,
          pnl: 5,
        },
      ],
      { ...getTimelineFieldOptions(1440), firstMonth: 1, lastMonth: 3 }
    );
    const gain = result.cats.find(cat => cat.id === "gain")!;
    const loss = result.cats.find(cat => cat.id === "loss")!;
    expect(gain.box.bottom).toBeLessThanOrEqual(result.zeroY);
    expect(loss.box.top).toBeGreaterThanOrEqual(result.zeroY);
    expect(result.months.map(month => month.count)).toEqual([2, 0, 1]);
    expect(overlappingPairs(result.cats)).toEqual([]);
  });
});
