/** Deterministic, overlap-free layouts for both views. Pure: no React, no DOM. */
export type PackItem = {
  id: string;
  weight: number;
  labelWidth: number;
  labelHeight: number;
};
export type PackRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};
export type PackedCat = {
  id: string;
  x: number;
  y: number;
  size: number;
  box: PackRect;
};
export type PackResult = { cats: PackedCat[]; width: number; height: number };
export type SizeOptions = { minSize: number; maxSize: number; gap: number };
export type FieldOptions = SizeOptions & { aspect: number; margin: PackRect };

export const CAT_BOX_W = 0.68;
export const CAT_BOX_H = 0.9;
const STEP = 8;

/** Area is proportional to weight; the heaviest cat is always maxSize. */
export function catSize(
  weight: number,
  heaviest: number,
  options: SizeOptions
) {
  const safeWeight = Number.isFinite(weight) ? Math.max(0, weight) : 0;
  const safeHeaviest = Number.isFinite(heaviest) ? Math.max(0, heaviest) : 0;
  if (!(safeHeaviest > 0)) return options.minSize;
  return Math.max(
    options.minSize,
    options.maxSize * Math.sqrt(safeWeight / safeHeaviest)
  );
}

function boxSize(item: PackItem, size: number, gap: number) {
  const labelWidth = Number.isFinite(item.labelWidth)
    ? Math.max(0, item.labelWidth)
    : 0;
  const labelHeight = Number.isFinite(item.labelHeight)
    ? Math.max(0, item.labelHeight)
    : 0;
  return {
    w: Math.max(size * CAT_BOX_W, labelWidth) + gap,
    h: size * CAT_BOX_H + labelHeight + gap,
  };
}

const hits = (a: PackRect, b: PackRect) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const catAt = (
  id: string,
  size: number,
  box: PackRect,
  gap: number
): PackedCat => ({
  id,
  size,
  box,
  x: (box.left + box.right) / 2,
  y: box.top + gap / 2 + (size * CAT_BOX_H) / 2,
});

function shift(cats: PackedCat[], dx: number, dy: number) {
  return cats.map(cat => ({
    ...cat,
    x: cat.x + dx,
    y: cat.y + dy,
    box: {
      left: cat.box.left + dx,
      right: cat.box.right + dx,
      top: cat.box.top + dy,
      bottom: cat.box.bottom + dy,
    },
  }));
}

function finish(cats: PackedCat[], margin: PackRect): PackResult {
  if (!cats.length) return { cats, width: 0, height: 0 };
  const left = Math.min(...cats.map(cat => cat.box.left));
  const right = Math.max(...cats.map(cat => cat.box.right));
  const top = Math.min(...cats.map(cat => cat.box.top));
  const bottom = Math.max(...cats.map(cat => cat.box.bottom));
  return {
    cats: shift(cats, margin.left - left, margin.top - top),
    width: right - left + margin.left + margin.right,
    height: bottom - top + margin.top + margin.bottom,
  };
}

/** Holdings: heaviest in the middle, the rest gathered around it. The field grows as needed. */
export function packField(
  items: PackItem[],
  options: FieldOptions
): PackResult {
  const sorted = [...items].sort(
    (a, b) => b.weight - a.weight || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
  const heaviest = sorted[0]?.weight ?? 0;
  const placed: PackedCat[] = [];

  for (const item of sorted) {
    const size = catSize(item.weight, heaviest, options);
    const { w, h } = boxSize(item, size, options.gap);
    let best: PackRect | null = null;
    let bestCost = Infinity;

    for (let ring = 0; ; ring += 1) {
      const reach = ring * STEP;
      if (best && reach * reach >= bestCost) break;
      for (let i = -ring; i <= ring; i += 1) {
        const edge = Math.abs(i) === ring;
        for (let j = -ring; j <= ring; j += edge ? 1 : Math.max(1, ring * 2)) {
          const cx = i * STEP * options.aspect;
          const cy = j * STEP;
          const cost = (cx / options.aspect) ** 2 + cy ** 2;
          if (cost >= bestCost) continue;
          const box = {
            left: cx - w / 2,
            right: cx + w / 2,
            top: cy - h / 2,
            bottom: cy + h / 2,
          };
          if (placed.some(placedCat => hits(box, placedCat.box))) continue;
          best = box;
          bestCost = cost;
        }
      }
    }

    placed.push(catAt(item.id, size, best as PackRect, options.gap));
  }

  return finish(placed, options.margin);
}

export type TimelineItem = PackItem & { month: number | null; pnl: number };
export type TimelineMonth = {
  month: number | null;
  left: number;
  width: number;
  count: number;
};
export type TimelineOptions = SizeOptions & {
  firstMonth: number;
  lastMonth: number;
  emptyWidth: number;
  perColumn: number;
  lineGap: number;
  margin: PackRect;
};
export type TimelineResult = PackResult & {
  months: TimelineMonth[];
  zeroY: number;
};

function packTimelineMonth(
  month: number | null,
  items: TimelineItem[],
  left: number,
  heaviest: number,
  options: TimelineOptions
) {
  if (!items.length) {
    return {
      cats: [] as PackedCat[],
      month: { month, left, width: options.emptyWidth, count: 0 },
      width: options.emptyWidth,
    };
  }

  const sides = [
    items.filter(item => item.pnl >= 0),
    items.filter(item => item.pnl < 0),
  ];
  const across = Math.max(
    1,
    Math.ceil(Math.max(sides[0].length, sides[1].length) / options.perColumn)
  );
  const cell = Math.max(
    ...items.map(
      item =>
        boxSize(item, catSize(item.weight, heaviest, options), options.gap).w
    )
  );
  const cats: PackedCat[] = [];

  sides.forEach((side, below) => {
    const ordered = [...side].sort(
      (a, b) =>
        Math.abs(a.pnl) - Math.abs(b.pnl) ||
        (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    );
    let edge = options.lineGap;
    for (let start = 0; start < ordered.length; start += across) {
      const row = ordered.slice(start, start + across).map(item => {
        const size = catSize(item.weight, heaviest, options);
        return { item, size, ...boxSize(item, size, options.gap) };
      });
      const rowHeight = Math.max(...row.map(entry => entry.h));
      const inset = ((across - row.length) * cell) / 2;
      row.forEach(({ item, size, w, h }, index) => {
        const cx = left + inset + cell * (index + 0.5);
        const top = below ? edge : -edge - h;
        cats.push(
          catAt(
            item.id,
            size,
            { left: cx - w / 2, right: cx + w / 2, top, bottom: top + h },
            options.gap
          )
        );
      });
      // A sub-pixel seam prevents adjacent rows from intersecting after
      // floating-point translation without changing the visual rhythm.
      edge += rowHeight + 0.01;
    }
  });

  const width = cell * across;
  return {
    cats,
    month: { month, left, width, count: items.length },
    width,
  };
}

/** Transactions: dated month columns plus an honest No date column when needed. */
export function packTimeline(
  items: TimelineItem[],
  options: TimelineOptions
): TimelineResult {
  const heaviest = items.reduce(
    (maximum, item) => Math.max(maximum, item.weight),
    0
  );
  const cats: PackedCat[] = [];
  const months: TimelineMonth[] = [];
  let left = 0;

  for (let month = options.firstMonth; month <= options.lastMonth; month += 1) {
    const here = items.filter(item => item.month === month);
    const packed = packTimelineMonth(month, here, left, heaviest, options);
    cats.push(...packed.cats);
    months.push(packed.month);
    left += packed.width;
  }

  const undated = items.filter(item => item.month === null);
  if (undated.length) {
    const packed = packTimelineMonth(null, undated, left, heaviest, options);
    cats.push(...packed.cats);
    months.push(packed.month);
    left += packed.width;
  }

  const top = Math.min(-options.lineGap, ...cats.map(cat => cat.box.top));
  const bottom = Math.max(options.lineGap, ...cats.map(cat => cat.box.bottom));
  return {
    cats: shift(cats, options.margin.left, options.margin.top - top),
    months: months.map(month => ({
      ...month,
      left: month.left + options.margin.left,
    })),
    zeroY: options.margin.top - top,
    width: left + options.margin.left + options.margin.right,
    height: bottom - top + options.margin.top + options.margin.bottom,
  };
}

export function getHoldingsFieldOptions(viewportWidth: number): FieldOptions {
  const phone = viewportWidth < 640;
  const compactHeader = viewportWidth < 768;
  return {
    minSize: phone ? 56 : 64,
    maxSize: phone ? 190 : 300,
    gap: phone ? 10 : 14,
    aspect: phone ? 0.75 : 1.6,
    margin: {
      left: compactHeader ? 24 : 384,
      right: phone ? 24 : 48,
      top: compactHeader ? 340 : 168,
      bottom: phone ? 150 : 120,
    },
  };
}

export function getTimelineFieldOptions(
  viewportWidth: number
): Omit<TimelineOptions, "firstMonth" | "lastMonth"> {
  const phone = viewportWidth < 640;
  const compactHeader = viewportWidth < 768;
  return {
    minSize: phone ? 56 : 64,
    maxSize: phone ? 140 : 190,
    gap: phone ? 10 : 12,
    emptyWidth: phone ? 44 : 56,
    perColumn: phone ? 6 : 5,
    lineGap: phone ? 24 : 26,
    margin: {
      left: compactHeader ? 24 : 384,
      right: phone ? 24 : 48,
      top: compactHeader ? 340 : 168,
      bottom: phone ? 150 : 120,
    },
  };
}

export function centerCatScroll(
  cat: PackedCat,
  viewportWidth: number,
  viewportHeight: number
) {
  return {
    left: Math.max(0, cat.x - viewportWidth / 2),
    top: Math.max(0, cat.y - viewportHeight / 2),
  };
}

export function fitFieldScale(
  field: PackResult,
  viewportWidth: number,
  viewportHeight: number,
  padding = 24,
  minTargetSize = 0
) {
  if (!field.width || !field.height) return 1;
  const fit = Math.min(
    1,
    Math.max(1, viewportWidth - padding * 2) / field.width,
    Math.max(1, viewportHeight - padding * 2) / field.height
  );
  if (!minTargetSize || !field.cats.length) return fit;
  const smallestBox = Math.min(
    ...field.cats.map(cat =>
      Math.min(cat.box.right - cat.box.left, cat.box.bottom - cat.box.top)
    )
  );
  return Math.max(fit, minTargetSize / Math.max(1, smallestBox));
}
