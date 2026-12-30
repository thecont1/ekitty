import { describe, expect, it } from "vitest";
import { legendShouldAutoOpen, readLegendSeen, writeLegendSeen } from "./uiState";

describe("legend persistence", () => {
  it("auto-opens until the versioned seen flag is explicitly written", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };

    expect(readLegendSeen(storage)).toBe(false);
    expect(legendShouldAutoOpen(storage)).toBe(true);
    writeLegendSeen(storage);
    expect(readLegendSeen(storage)).toBe(true);
    expect(legendShouldAutoOpen(storage)).toBe(false);
  });

  it("fails open when storage access is blocked", () => {
    const storage = {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("blocked"); },
    };

    expect(legendShouldAutoOpen(storage)).toBe(true);
    expect(() => writeLegendSeen(storage)).not.toThrow();
  });
});
