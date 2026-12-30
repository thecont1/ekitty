import { describe, expect, it, vi } from "vitest";
import {
  closeTopOverlay,
  readShowHalos,
  writeShowHalos,
} from "./portfolioOverlays";

describe("closeTopOverlay", () => {
  it("closes only the topmost overlay", () => {
    const closeDrawer = vi.fn();
    const closeLegend = vi.fn();
    const closeSelected = vi.fn();
    const closeCompanyFocus = vi.fn();
    const event = { preventDefault: vi.fn() };

    closeTopOverlay(
      {
        drawerOpen: true,
        legendOpen: true,
        selectedId: "cat",
        focusedCompany: "Acme",
      },
      {
        closeDrawer,
        closeLegend,
        closeSelected,
        closeCompanyFocus,
        markLegendSeen: vi.fn(),
      },
      event
    );

    expect(closeDrawer).toHaveBeenCalledOnce();
    expect(closeLegend).not.toHaveBeenCalled();
    expect(closeSelected).not.toHaveBeenCalled();
    expect(closeCompanyFocus).not.toHaveBeenCalled();
    expect(event.preventDefault).toHaveBeenCalledOnce();
  });

  it("closes company focus after details and other overlays are closed", () => {
    const closeCompanyFocus = vi.fn();
    const event = { preventDefault: vi.fn() };

    closeTopOverlay(
      {
        drawerOpen: false,
        legendOpen: false,
        selectedId: null,
        focusedCompany: "Acme",
      },
      {
        closeDrawer: vi.fn(),
        closeLegend: vi.fn(),
        closeSelected: vi.fn(),
        closeCompanyFocus,
        markLegendSeen: vi.fn(),
      },
      event
    );

    expect(closeCompanyFocus).toHaveBeenCalledOnce();
    expect(event.preventDefault).toHaveBeenCalledOnce();
  });
});

describe("emphasis halo persistence", () => {
  it("round-trips the seen value and fails closed when storage is blocked", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    expect(readShowHalos(storage)).toBe(false);
    writeShowHalos(storage, true);
    expect(readShowHalos(storage)).toBe(true);
    writeShowHalos(storage, false);
    expect(readShowHalos(storage)).toBe(false);

    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readShowHalos(blocked)).toBe(false);
    expect(() => writeShowHalos(blocked, false)).not.toThrow();
  });
});
