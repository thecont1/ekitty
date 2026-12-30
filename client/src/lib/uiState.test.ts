import { describe, expect, it } from "vitest";
import { shouldShowOpeningGuide, writeOpeningGuideSeen } from "./uiState";

describe("opening guidance persistence", () => {
  it("shows until dismissed and then stays dismissed", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value);
      },
    };

    expect(shouldShowOpeningGuide(storage)).toBe(true);
    writeOpeningGuideSeen(storage);
    expect(shouldShowOpeningGuide(storage)).toBe(false);
  });

  it("fails open when storage access is blocked", () => {
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };

    expect(shouldShowOpeningGuide(storage)).toBe(true);
    expect(() => writeOpeningGuideSeen(storage)).not.toThrow();
  });
});
