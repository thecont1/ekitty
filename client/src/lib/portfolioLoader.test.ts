import { describe, expect, it } from "vitest";
import { loadDemoPortfolio } from "./portfolioLoader";

const csv = "company,buy_qty,avg_price,current_price\nAlpha,1,100,110";

function response(body: string, init: ResponseInit = {}) {
  return new Response(body, {
    status: 200,
    headers: { "content-type": "text/plain" },
    ...init,
  });
}

describe("demo portfolio loading", () => {
  it("fetches CSV and metadata without cache and keeps the declared price date", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), init });
      return String(input).endsWith("portfolio-meta.json")
        ? response(JSON.stringify({ pricesAsOf: "2026-12-30" }), {
            headers: { "content-type": "application/json" },
          })
        : response(csv, {
            headers: { "last-modified": "Wed, 30 Dec 2026 00:00:00 GMT" },
          });
    }) as typeof fetch;

    const loaded = await loadDemoPortfolio(
      "/data/portfolio.csv",
      "/data/portfolio-meta.json",
      fetchImpl
    );

    expect(loaded.records).toHaveLength(1);
    expect(loaded.pricesAsOf).toBe("2026-12-30");
    expect(loaded.lastModified).toBe("Wed, 30 Dec 2026 00:00:00 GMT");
    expect(calls.map(call => call.url)).toEqual([
      "/data/portfolio.csv",
      "/data/portfolio-meta.json",
    ]);
    expect(calls.every(call => call.init?.cache === "no-cache")).toBe(true);
  });

  it("still loads the CSV when metadata is unavailable or invalid", async () => {
    const fetchImpl = (async (input: RequestInfo | URL) =>
      String(input).endsWith("portfolio-meta.json")
        ? response("not json", {
            headers: { "content-type": "application/json" },
          })
        : response(csv)) as typeof fetch;

    const loaded = await loadDemoPortfolio(
      "/data/portfolio.csv",
      "/data/portfolio-meta.json",
      fetchImpl
    );

    expect(loaded.records).toHaveLength(1);
    expect(loaded.pricesAsOf).toBeNull();
  });

  it("rejects an unavailable CSV even when metadata is valid", async () => {
    const fetchImpl = (async (input: RequestInfo | URL) =>
      String(input).endsWith("portfolio-meta.json")
        ? response(JSON.stringify({ pricesAsOf: "2026-12-30" }), {
            headers: { "content-type": "application/json" },
          })
        : response("unavailable", { status: 503 })) as typeof fetch;

    await expect(
      loadDemoPortfolio(
        "/data/portfolio.csv",
        "/data/portfolio-meta.json",
        fetchImpl
      )
    ).rejects.toThrow("Portfolio download failed (503).");
  });

  it("rejects an invalid purchase date even when metadata is valid", async () => {
    const invalidCsv =
      "company,buy_qty,avg_price,current_price,txn_date\nAlpha,1,100,110,not-a-date";
    const fetchImpl = (async (input: RequestInfo | URL) =>
      String(input).endsWith("portfolio-meta.json")
        ? response(JSON.stringify({ pricesAsOf: "2026-12-30" }), {
            headers: { "content-type": "application/json" },
          })
        : response(invalidCsv)) as typeof fetch;

    await expect(
      loadDemoPortfolio(
        "/data/portfolio.csv",
        "/data/portfolio-meta.json",
        fetchImpl
      )
    ).rejects.toThrow("Row 2 has an invalid buy date.");
  });
});
