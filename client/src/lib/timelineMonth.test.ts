import { describe, expect, it, vi } from "vitest";
import { timelineMonthFromDate } from "./timelineMonth";

describe("timelineMonthFromDate", () => {
  it("keeps a first-of-month date in its literal calendar month west of UTC", () => {
    vi.stubEnv("TZ", "America/Los_Angeles");
    try {
      expect(timelineMonthFromDate("2026-01-01")).toBe(2026 * 12);
      expect(timelineMonthFromDate("2026-12-01")).toBe(2026 * 12 + 11);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("returns null for missing or invalid calendar dates", () => {
    expect(timelineMonthFromDate()).toBeNull();
    expect(timelineMonthFromDate("")).toBeNull();
    expect(timelineMonthFromDate("2026-13-01")).toBeNull();
    expect(timelineMonthFromDate("not-a-date")).toBeNull();
  });
});
