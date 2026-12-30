import { parsePortfolioCsv, type PortfolioLot } from "./portfolio";
import { parsePortfolioMeta, type PortfolioMeta } from "./portfolioMeta";

export type ParsedPortfolioResponse = {
  records: PortfolioLot[];
  text: string;
  lastModified: string | null;
};

export type LoadedDemoPortfolio = ParsedPortfolioResponse & PortfolioMeta;

export async function parsePortfolioResponse(
  response: Response
): Promise<ParsedPortfolioResponse> {
  if (!response.ok) {
    throw new Error(`Portfolio download failed (${response.status}).`);
  }

  const text = await response.text();
  const parsed = parsePortfolioCsv(text);
  if (parsed.error) throw new Error(parsed.error);

  return {
    records: parsed.records,
    text,
    lastModified: response.headers.get("last-modified"),
  };
}

export async function loadDemoPortfolio(
  csvUrl: string,
  metaUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<LoadedDemoPortfolio> {
  const csv = fetchImpl(csvUrl, { cache: "no-cache" }).then(
    parsePortfolioResponse
  );
  const meta = fetchImpl(metaUrl, { cache: "no-cache" })
    .then(async response => {
      if (!response.ok) return { pricesAsOf: null };
      return parsePortfolioMeta(await response.json());
    })
    .catch(() => ({ pricesAsOf: null }));

  const [portfolio, metadata] = await Promise.all([csv, meta]);
  return { ...portfolio, ...metadata };
}
