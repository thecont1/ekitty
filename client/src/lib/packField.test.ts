import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  asHoldingPoints,
  asTransactionPoints,
  parsePortfolioCsv,
} from "./portfolio";
import { timelineMonthFromDate } from "./timelineMonth";
import { deriveHoldingVisuals } from "./portfolioVisuals";
import {
  catSize,
  centerCatScroll,
  fitFieldScale,
  getHoldingsFieldOptions,
  getTimelineFieldOptions,
  packField,
  packTimeline,
  type PackItem,
  type PackedCat,
  type TimelineItem,
} from "./packField";

const csvPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../public/data/portfolio.csv"
);
const records = parsePortfolioCsv(readFileSync(csvPath, "utf8")).records;
const holdings = asHoldingPoints(records);
const visuals = deriveHoldingVisuals(holdings, "portfolio-impact");
const transactions = asTransactionPoints(records);
const transactionVisuals = deriveHoldingVisuals(
  transactions,
  "portfolio-impact"
);

function realItems(viewportWidth: number): PackItem[] {
  return visuals.map(holding => ({
    id: holding.id,
    weight: holding.visuals.sizeRaw,
    labelWidth: viewportWidth < 640 ? 160 : 190,
    labelHeight: 68,
  }));
}

function realTimelineItems(viewportWidth: number): TimelineItem[] {
  return transactionVisuals.map(transaction => ({
    id: transaction.id,
    weight: transaction.visuals.sizeRaw,
    labelWidth: viewportWidth < 640 ? 160 : 190,
    labelHeight: 68,
    month: timelineMonthFromDate(transaction.oldestDate),
    pnl: transaction.pnl,
  }));
}

function realTimelineOptions(items: TimelineItem[], viewportWidth: number) {
  const dated = items
    .map(item => item.month)
    .filter((month): month is number => month !== null);
  return {
    ...getTimelineFieldOptions(viewportWidth),
    firstMonth: dated.length ? Math.min(...dated) : 0,
    lastMonth: dated.length ? Math.max(...dated) : -1,
  };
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
  it("fits the whole field or preserves the requested minimum target size", () => {
    const field = packField(realItems(1440), getHoldingsFieldOptions(1440));
    const readable = fitFieldScale(field, 1440, 900, 24, 45);
    const smallestBox = Math.min(
      ...field.cats.map(cat =>
        Math.min(cat.box.right - cat.box.left, cat.box.bottom - cat.box.top)
      )
    );
    expect(readable * smallestBox).toBeGreaterThanOrEqual(45);

    const timelineItems = realTimelineItems(1440);
    const timeline = packTimeline(
      timelineItems,
      realTimelineOptions(timelineItems, 1440)
    );
    const overview = fitFieldScale(timeline, 1440, 900);
    expect(timeline.width * overview).toBeLessThanOrEqual(1440 - 48);
    expect(timeline.height * overview).toBeLessThanOrEqual(900 - 48);
  });

  it("uses the agreed desktop and phone options", () => {
    expect(getHoldingsFieldOptions(1440)).toEqual({
      minSize: 64,
      maxSize: 300,
      gap: 14,
      aspect: 1.6,
      margin: { left: 384, right: 48, top: 168, bottom: 120 },
    });
    expect(getHoldingsFieldOptions(390)).toEqual({
      minSize: 56,
      maxSize: 190,
      gap: 10,
      aspect: 0.75,
      margin: { left: 24, right: 24, top: 340, bottom: 150 },
    });
    expect(getHoldingsFieldOptions(700)).toEqual({
      minSize: 64,
      maxSize: 300,
      gap: 14,
      aspect: 1.6,
      margin: { left: 24, right: 48, top: 340, bottom: 120 },
    });
    expect(getHoldingsFieldOptions(767)).toEqual({
      minSize: 64,
      maxSize: 300,
      gap: 14,
      aspect: 1.6,
      margin: { left: 24, right: 48, top: 340, bottom: 120 },
    });
    expect(getHoldingsFieldOptions(768)).toEqual({
      minSize: 64,
      maxSize: 300,
      gap: 14,
      aspect: 1.6,
      margin: { left: 384, right: 48, top: 168, bottom: 120 },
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

describe("packTimeline Transactions", () => {
  it("uses the agreed desktop and phone options", () => {
    expect(getTimelineFieldOptions(1440)).toEqual({
      minSize: 64,
      maxSize: 190,
      gap: 12,
      emptyWidth: 56,
      perColumn: 5,
      lineGap: 26,
      margin: { left: 384, right: 48, top: 168, bottom: 120 },
    });
    expect(getTimelineFieldOptions(390)).toEqual({
      minSize: 56,
      maxSize: 140,
      gap: 10,
      emptyWidth: 44,
      perColumn: 6,
      lineGap: 24,
      margin: { left: 24, right: 24, top: 340, bottom: 150 },
    });
    expect(getTimelineFieldOptions(700)).toEqual({
      minSize: 64,
      maxSize: 190,
      gap: 12,
      emptyWidth: 56,
      perColumn: 5,
      lineGap: 26,
      margin: { left: 24, right: 48, top: 340, bottom: 120 },
    });
    expect(getTimelineFieldOptions(767)).toEqual({
      minSize: 64,
      maxSize: 190,
      gap: 12,
      emptyWidth: 56,
      perColumn: 5,
      lineGap: 26,
      margin: { left: 24, right: 48, top: 340, bottom: 120 },
    });
    expect(getTimelineFieldOptions(768)).toEqual({
      minSize: 64,
      maxSize: 190,
      gap: 12,
      emptyWidth: 56,
      perColumn: 5,
      lineGap: 26,
      margin: { left: 384, right: 48, top: 168, bottom: 120 },
    });
  });

  it.each([1440, 390])(
    "places every real purchase in its month without overlap at %ipx",
    viewportWidth => {
      const items = realTimelineItems(viewportWidth);
      const options = realTimelineOptions(items, viewportWidth);
      const result = packTimeline(items, options);

      expect(result.cats).toHaveLength(transactions.length);
      expect(overlappingPairs(result.cats)).toEqual([]);
      expectFiniteCats(result.cats);
      expect(result.months.reduce((sum, month) => sum + month.count, 0)).toBe(
        transactions.length
      );

      const gains = transactions.filter(point => point.pnl >= 0);
      const losses = transactions.filter(point => point.pnl < 0);
      expect(gains).toHaveLength(61);
      expect(losses).toHaveLength(124);
      items.forEach(item => {
        const cat = result.cats.find(candidate => candidate.id === item.id)!;
        const month = result.months.find(
          candidate => candidate.month === item.month
        )!;
        expect(cat.box.left).toBeGreaterThanOrEqual(month.left - 0.001);
        expect(cat.box.right).toBeLessThanOrEqual(
          month.left + month.width + 0.001
        );
        if (item.pnl >= 0)
          expect(cat.box.bottom).toBeLessThanOrEqual(result.zeroY);
        else expect(cat.box.top).toBeGreaterThanOrEqual(result.zeroY);
      });

      const latestMonth = Math.max(
        ...items
          .map(item => item.month)
          .filter((month): month is number => month !== null)
      );
      expect(result.months.at(-1)?.month).toBe(latestMonth);
      expect(
        Math.max(...result.months.map(month => month.width))
      ).toBeLessThanOrEqual(2_880);
    }
  );

  it("is deterministic for identical input", () => {
    const items = realTimelineItems(1440);
    const options = realTimelineOptions(items, 1440);
    expect(packTimeline(items, options)).toEqual(packTimeline(items, options));
  });

  it("does not let a zero-cost purchase affect any other cat's size", () => {
    const items = realTimelineItems(1440);
    const options = realTimelineOptions(items, 1440);
    const withZero = packTimeline(items, options);
    const withoutZero = packTimeline(
      items.filter(item => item.weight !== 0),
      options
    );
    const zeroIds = new Set(
      items.filter(item => item.weight === 0).map(item => item.id)
    );
    const sizes = (result: typeof withZero) =>
      Object.fromEntries(
        result.cats
          .filter(cat => !zeroIds.has(cat.id))
          .map(cat => [cat.id, cat.size])
      );
    expect(zeroIds.size).toBeGreaterThan(0);
    expect(sizes(withZero)).toEqual(sizes(withoutZero));
  });

  it("puts undated purchases only in a final No date column", () => {
    const items: TimelineItem[] = [
      {
        id: "dated",
        weight: 100,
        labelWidth: 80,
        labelHeight: 34,
        month: 10,
        pnl: 20,
      },
      {
        id: "undated",
        weight: 50,
        labelWidth: 80,
        labelHeight: 34,
        month: null,
        pnl: -10,
      },
    ];
    const result = packTimeline(items, {
      ...getTimelineFieldOptions(1440),
      firstMonth: 10,
      lastMonth: 10,
    });
    expect(result.months.map(month => month.month)).toEqual([10, null]);
    expect(result.months.map(month => month.count)).toEqual([1, 1]);
    const undated = result.cats.find(cat => cat.id === "undated")!;
    const noDate = result.months[1];
    expect(undated.box.left).toBeGreaterThanOrEqual(noDate.left - 0.001);
    expect(undated.box.right).toBeLessThanOrEqual(
      noDate.left + noDate.width + 0.001
    );
    expect(undated.box.top).toBeGreaterThanOrEqual(result.zeroY);
  });

  it("keeps a 60-month history in its true months", () => {
    const firstMonth = 2020 * 12;
    const items: TimelineItem[] = Array.from({ length: 60 }, (_, index) => ({
      id: `month-${index}`,
      weight: 100 + index,
      labelWidth: 80,
      labelHeight: 34,
      month: firstMonth + index,
      pnl: index % 2 === 0 ? 10 : -10,
    }));
    const result = packTimeline(items, {
      ...getTimelineFieldOptions(1440),
      firstMonth,
      lastMonth: firstMonth + 59,
    });
    expect(result.months).toHaveLength(60);
    expect(result.months.every(month => month.count === 1)).toBe(true);
    items.forEach((item, index) => {
      const cat = result.cats.find(candidate => candidate.id === item.id)!;
      const month = result.months[index];
      expect(month.month).toBe(item.month);
      expect(cat.box.left).toBeGreaterThanOrEqual(month.left - 0.001);
      expect(cat.box.right).toBeLessThanOrEqual(
        month.left + month.width + 0.001
      );
    });
  });

  it("keeps empty months visible as narrow honest gaps", () => {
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
          month: 3,
          pnl: -10,
        },
      ],
      { ...getTimelineFieldOptions(1440), firstMonth: 1, lastMonth: 3 }
    );
    expect(result.months.map(month => month.count)).toEqual([1, 0, 1]);
    expect(result.months[1].width).toBe(56);
    expect(overlappingPairs(result.cats)).toEqual([]);
  });
});
