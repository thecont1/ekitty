export type PortfolioMeta = {
  pricesAsOf: string | null;
};

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function parsePortfolioMeta(value: unknown): PortfolioMeta {
  if (!value || typeof value !== "object") return { pricesAsOf: null };
  const candidate = (value as { pricesAsOf?: unknown }).pricesAsOf;
  return { pricesAsOf: isCalendarDate(candidate) ? candidate : null };
}
