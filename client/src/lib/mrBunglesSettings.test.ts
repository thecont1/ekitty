import { describe, expect, it } from "vitest";
import {
  clearMrBunglesSettings,
  defaultMrBunglesSettings,
  loadMrBunglesSettings,
  loadMrBunglesNoticeDismissed,
  MR_BUNGLES_NOTICE_DISMISSED_KEY,
  MR_BUNGLES_SETTINGS_KEY,
  saveMrBunglesNoticeDismissed,
  saveMrBunglesSettings,
  toMrBunglesProviderConfig,
  validateMrBunglesSettings,
} from "./mrBunglesSettings";

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
    values,
  };
}

describe("Mr. Bungles settings", () => {
  it("persists provider, base URL, model, and API key locally", () => {
    const local = storage();
    const settings = {
      provider: "openai" as const,
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-test",
      apiKey: "local-secret",
    };
    expect(saveMrBunglesSettings(local, settings)).toBe(true);
    expect(loadMrBunglesSettings(local)).toEqual(settings);
    expect(local.values.has(MR_BUNGLES_SETTINGS_KEY)).toBe(true);
  });

  it("rejects malformed or unsafe stored settings", () => {
    for (const value of [
      "not json",
      JSON.stringify({
        provider: "other",
        baseUrl: "https://x.test",
        model: "m",
        apiKey: "k",
      }),
      JSON.stringify({
        provider: "openai",
        baseUrl: "https://x.test",
        model: "",
        apiKey: "k",
      }),
    ]) {
      expect(
        loadMrBunglesSettings(storage({ [MR_BUNGLES_SETTINGS_KEY]: value }))
      ).toBeNull();
    }
  });

  it("clears stored settings even when storage is unavailable", () => {
    const local = storage();
    saveMrBunglesSettings(local, defaultMrBunglesSettings("morph"));
    expect(clearMrBunglesSettings(local)).toBe(true);
    expect(loadMrBunglesSettings(local)).toBeNull();
    expect(
      clearMrBunglesSettings({
        setItem: () => undefined,
        removeItem: () => {
          throw new Error("blocked");
        },
      })
    ).toBe(false);
  });

  it("validates model and provider URL without exposing the key", () => {
    expect(
      validateMrBunglesSettings({
        provider: "openai",
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-test",
      })
    ).toBeNull();
    expect(
      validateMrBunglesSettings({
        provider: "openai",
        baseUrl: "http://api.openai.com/v1",
        model: "gpt-test",
      })
    ).toMatch(/HTTPS/);
    expect(
      validateMrBunglesSettings({
        provider: "openai",
        baseUrl: "https://user:secret@api.openai.com/v1",
        model: "gpt-test",
      })
    ).toMatch(/HTTPS/);
    expect(
      validateMrBunglesSettings({
        provider: "openai",
        baseUrl: "https://api.openai.com/v1",
        model: "",
      })
    ).toMatch(/model/);
  });

  it("normalizes the provider config while retaining the local key", () => {
    expect(
      toMrBunglesProviderConfig({
        provider: "morph",
        baseUrl: " https://api.morphllm.com/v1/ ",
        model: " morph-kimik3 ",
        apiKey: " local-secret ",
      })
    ).toEqual({
      provider: "morph",
      baseUrl: "https://api.morphllm.com/v1",
      model: "morph-kimik3",
      apiKey: "local-secret",
    });
  });

  it("remembers when the Mr. Bungles privacy notice is dismissed", () => {
    const local = storage();
    expect(loadMrBunglesNoticeDismissed(local)).toBe(false);
    expect(saveMrBunglesNoticeDismissed(local)).toBe(true);
    expect(local.values.get(MR_BUNGLES_NOTICE_DISMISSED_KEY)).toBe("true");
    expect(loadMrBunglesNoticeDismissed(local)).toBe(true);
  });

  it("keeps the notice dismissed for the tab when browser storage is blocked", () => {
    expect(
      loadMrBunglesNoticeDismissed({
        getItem: () => {
          throw new Error("blocked");
        },
      })
    ).toBe(false);
    expect(
      saveMrBunglesNoticeDismissed({
        setItem: () => {
          throw new Error("blocked");
        },
        removeItem: () => undefined,
      })
    ).toBe(false);
  });
});
