import { describe, expect, it } from "vitest";
import { daylightAt, hourOf } from "../../src/domain/world/daylight";

describe("daylight", () => {
  it("is full bright at midday and dark at midnight", () => {
    expect(daylightAt(12)).toEqual({ tint: 0xffffff, darkness: 0 });
    const night = daylightAt(0);
    expect(night.darkness).toBeCloseTo(1, 5);
    expect(daylightAt(23).darkness).toBeGreaterThan(0.95);
  });
  it("transitions smoothly through dawn and dusk", () => {
    const dawn = daylightAt(7).darkness;
    expect(dawn).toBeGreaterThan(0);
    expect(dawn).toBeLessThan(daylightAt(5).darkness);
    expect(daylightAt(19).darkness).toBeGreaterThan(daylightAt(18).darkness);
  });
  it("wraps and stays in range for any hour", () => {
    for (const h of [-5, 0, 6.5, 12, 24, 25.5, 100]) {
      const d = daylightAt(h);
      expect(d.darkness).toBeGreaterThanOrEqual(0);
      expect(d.darkness).toBeLessThanOrEqual(1);
    }
    expect(daylightAt(24).tint).toBe(daylightAt(0).tint);
  });
  it("reads the hour from a date", () => {
    expect(hourOf(new Date(2026, 0, 1, 13, 30))).toBeCloseTo(13.5, 5);
  });
});
