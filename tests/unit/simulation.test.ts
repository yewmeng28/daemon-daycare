import { describe, expect, it } from "vitest";
import { createCareState } from "../../src/domain/care/state";
import { MAX_OFFLINE_MS, elapsedMs, formatDuration, simulateGame } from "../../src/domain/simulation/simulate";

const HOUR = 3600_000;
const T0 = 1_700_000_000_000;

describe("elapsed time", () => {
  it("is the difference, never negative, and capped", () => {
    expect(elapsedMs(T0, T0 + HOUR)).toBe(HOUR);
    expect(elapsedMs(T0, T0 - HOUR)).toBe(0); // clock moved backwards
    expect(elapsedMs(T0, T0 + 1000 * HOUR)).toBe(MAX_OFFLINE_MS);
    expect(elapsedMs(NaN, T0)).toBe(0);
  });
  it("formats durations", () => {
    expect(formatDuration(3 * HOUR + 12 * 60_000)).toBe("3h 12m");
    expect(formatDuration(45 * 60_000)).toBe("45m");
    expect(formatDuration(20_000)).toBe("20s");
  });
});

describe("offline progression", () => {
  for (const hours of [1, 8, 24, 72]) {
    it(`${hours}h keeps every need in range and never harms health`, () => {
      const s = createCareState(T0);
      const r = simulateGame(s, T0 + hours * HOUR);
      expect(r.elapsedMs).toBe(hours * HOUR);
      expect(r.state.lastSimulatedAt).toBe(T0 + hours * HOUR);
      r.state.daemons.forEach((d, i) => {
        for (const v of Object.values(d.needs)) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(100);
        }
        expect(d.needs.health).toBeGreaterThanOrEqual(s.daemons[i].needs.health);
      });
    });
  }
  it("hunger falls with time away, more over longer gaps", () => {
    const s = createCareState(T0);
    const h1 = simulateGame(s, T0 + HOUR).state.daemons[0].needs.hunger;
    const h8 = simulateGame(s, T0 + 8 * HOUR).state.daemons[0].needs.hunger;
    expect(h1).toBeLessThan(s.daemons[0].needs.hunger);
    expect(h8).toBeLessThan(h1);
  });
  it("tired daemons fall asleep while away and are reported", () => {
    const s = createCareState(T0);
    s.daemons[0].needs.energy = 30;
    const r = simulateGame(s, T0 + 3 * HOUR);
    expect(r.events.some((e) => e.type === "slept" && e.daemonId === s.daemons[0].id)).toBe(true);
  });
  it("does not mutate its input and is deterministic", () => {
    const s = createCareState(T0);
    const copy = JSON.parse(JSON.stringify(s));
    const a = simulateGame(s, T0 + 24 * HOUR);
    const b = simulateGame(s, T0 + 24 * HOUR);
    expect(s).toEqual(copy);
    expect(a).toEqual(b);
  });
  it("zero elapsed time changes nothing", () => {
    const s = createCareState(T0);
    expect(simulateGame(s, T0).state.daemons).toEqual(s.daemons);
  });
});
