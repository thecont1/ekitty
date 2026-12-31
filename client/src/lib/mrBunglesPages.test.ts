import { describe, expect, it, vi } from "vitest";
import { handleMrBunglesRequest } from "../../../functions/api/mr-bungles";
import { MrBunglesBusyError } from "../../../server/mrBunglesService";
import {
  MrBunglesProviderError,
  MrBunglesUnavailableError,
} from "../../../server/mrBunglesProvider";
import {
  MR_BUNGLES_ERRORS,
  type MrBunglesReply,
} from "../../../shared/mrBungles";
import { buildMrBunglesDigest, type MrBunglesScope } from "./mrBunglesDigest";
import { asHoldingPoints, type PortfolioLot } from "./portfolio";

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
const digest = () =>
  buildMrBunglesDigest(
    asHoldingPoints(lots),
    "holdings",
    "portfolio-impact",
    scope
  )!;
const reply = (): MrBunglesReply => {
  const value = digest();
  return {
    targetId: value.directives[0].targetId,
    utterance: value.directives[0].text,
  };
};

function request(
  body: unknown = digest(),
  headers: Record<string, string> = {}
) {
  return new Request("https://ekitty.example/api/mr-bungles", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Host: "ekitty.example",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("Cloudflare Pages Mr. Bungles relay", () => {
  it("rejects non-POST methods with a JSON 405 and Allow header", async () => {
    const response = await handleMrBunglesRequest(
      new Request("https://ekitty.example/api/mr-bungles"),
      {},
      vi.fn()
    );
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
    expect(await response.json()).toEqual({
      code: "not_configured",
      error: MR_BUNGLES_ERRORS.not_configured.message,
    });
  });

  it("enforces same-origin and content-type boundaries", async () => {
    const handler = vi.fn();
    expect(
      (
        await handleMrBunglesRequest(
          request(digest(), { Origin: "https://other.example" }),
          {},
          handler
        )
      ).status
    ).toBe(403);
    expect(
      (
        await handleMrBunglesRequest(
          request(digest(), { "Content-Type": "text/plain" }),
          {},
          handler
        )
      ).status
    ).toBe(415);
    expect(handler).not.toHaveBeenCalled();
  });

  it("returns a grounded reply through the shared service", async () => {
    const handler = vi.fn(async () => reply());
    const response = await handleMrBunglesRequest(request(), {}, handler);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(reply());
    expect(handler).toHaveBeenCalledWith(digest(), undefined);
  });

  it("passes browser provider configuration through to the shared service", async () => {
    const config = {
      provider: "openai" as const,
      baseUrl: "https://api.deepseek.com",
      model: "deepseek-flash",
      apiKey: "local-secret",
    };
    const handler = vi.fn(async () => reply());
    const response = await handleMrBunglesRequest(
      request({ digest: digest(), config }),
      {},
      handler
    );
    expect(response.status).toBe(200);
    expect(handler).toHaveBeenCalledWith(digest(), config);
  });

  it("rejects malformed, oversized, and non-actionable requests", async () => {
    const handler = vi.fn();
    const malformed = new Request("https://ekitty.example/api/mr-bungles", {
      method: "POST",
      headers: { "Content-Type": "application/json", Host: "ekitty.example" },
      body: "{not json",
    });
    expect((await handleMrBunglesRequest(malformed, {}, handler)).status).toBe(
      400
    );
    expect(
      (await handleMrBunglesRequest(request({ version: 2 }), {}, handler))
        .status
    ).toBe(400);
    expect(
      (await handleMrBunglesRequest(request("x".repeat(33_000)), {}, handler))
        .status
    ).toBe(413);
    const empty = buildMrBunglesDigest(
      [],
      "holdings",
      "portfolio-impact",
      scope
    )!;
    expect(
      (await handleMrBunglesRequest(request(empty), {}, handler)).status
    ).toBe(422);
    expect(handler).not.toHaveBeenCalled();
  });

  it("maps busy and provider failures to the allowlisted safe errors", async () => {
    const busy = await handleMrBunglesRequest(request(), {}, async () => {
      throw new MrBunglesBusyError("Mr. Bungles is busy.", 1);
    });
    expect(busy.status).toBe(429);
    expect(busy.headers.get("retry-after")).toBe("1");

    for (const error of [
      new MrBunglesUnavailableError(),
      new MrBunglesProviderError("provider_auth"),
      new Error("secret upstream detail"),
    ]) {
      const response = await handleMrBunglesRequest(request(), {}, async () => {
        throw error;
      });
      expect([502, 503]).toContain(response.status);
      expect(JSON.stringify(await response.json())).not.toContain(
        "secret upstream detail"
      );
    }
    expect(MR_BUNGLES_ERRORS.provider_auth.status).toBe(502);
  });

  it("catches unhandled exceptions in the outer wrapper and returns a safe JSON error", async () => {
    const handler = vi.fn(async () => {
      throw new Error("secret inner detail");
    });
    const response = await handleMrBunglesRequest(request(), {}, handler);
    expect([502, 503]).toContain(response.status);
    const body = await response.json();
    expect(body).toHaveProperty("code");
    expect(JSON.stringify(body)).not.toContain("secret inner detail");
  });
});
