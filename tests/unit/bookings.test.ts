import { describe, expect, it } from "vitest";
import { createCareState } from "../../src/domain/care/state";
import {
  MAX_OFFERS, acceptOffer, advanceBookings, careScore, completeDueBookings, declineOffer, makeOffer,
  maxGuests, reputationLevel, rewardMultiplier, starsFor,
} from "../../src/domain/bookings/bookings";
import { PRICES, buyFood, rescueIfBroke } from "../../src/domain/economy/shop";
import { seeded, simulateGame } from "../../src/domain/simulation/simulate";
import { parseSave, serializeSave } from "../../src/persistence/save";
import { migrate } from "../../src/persistence/migrations";

const T0 = 1_700_000_000_000;
const HOUR = 3600_000;

function withOffer() {
  const s = createCareState(T0);
  s.offers.push(makeOffer(s, seeded(1)));
  return s;
}

describe("offers and acceptance", () => {
  it("accepting creates a guest daemon and a booking, and removes the offer", () => {
    const s = withOffer();
    const o = s.offers[0];
    const r = acceptOffer(s, o.id, T0);
    expect(r.ok).toBe(true);
    expect(s.offers).toHaveLength(0);
    expect(s.bookings[0]).toMatchObject({ daemonId: r.daemon!.id, endAt: T0 + o.durationMs, trainer: o.trainer });
    expect(r.daemon!.ownership).toEqual({ kind: "guest", owner: o.trainer });
  });
  it("respects the guest limit set by reputation", () => {
    const s = createCareState(T0);
    for (let i = 0; i < 4; i++) s.offers.push(makeOffer(s, seeded(i)));
    expect(maxGuests(0)).toBe(2);
    expect(acceptOffer(s, s.offers[0].id, T0).ok).toBe(true);
    expect(acceptOffer(s, s.offers[0].id, T0).ok).toBe(true);
    expect(acceptOffer(s, s.offers[0].id, T0).ok).toBe(false);
    expect(s.daemons.filter((d) => d.ownership.kind === "guest")).toHaveLength(2);
  });
  it("declining removes the offer; unknown offers fail", () => {
    const s = withOffer();
    expect(acceptOffer(s, "nope", T0).ok).toBe(false);
    declineOffer(s, s.offers[0].id);
    expect(s.offers).toHaveLength(0);
  });
  it("a shorter time scale shortens the stay but not the pay", () => {
    const a = makeOffer(createCareState(T0), seeded(7), 1);
    const b = makeOffer(createCareState(T0), seeded(7), 60);
    expect(b.durationMs).toBeCloseTo(a.durationMs / 60, 5);
    expect(b.baseReward).toBe(a.baseReward);
  });
});

describe("completion and rewards", () => {
  const stay = (needs: number) => {
    const s = withOffer();
    const g = acceptOffer(s, s.offers[0].id, T0).daemon!;
    g.needs = { hunger: needs, happiness: needs, energy: 50, cleanliness: needs, health: needs };
    return { s, g };
  };
  it("does nothing before the stay is over", () => {
    const { s } = stay(90);
    expect(completeDueBookings(s, T0 + 1000)).toEqual([]);
    expect(s.bookings).toHaveLength(1);
  });
  it("pays by care quality and returns the guest", () => {
    const great = stay(95);
    const poor = stay(10);
    const gEv = completeDueBookings(great.s, T0 + 10 * HOUR)[0];
    const pEv = completeDueBookings(poor.s, T0 + 10 * HOUR)[0];
    expect(gEv).toMatchObject({ type: "completed", stars: 3 });
    expect(pEv).toMatchObject({ type: "completed", stars: 1 });
    expect(great.s.coins).toBeGreaterThan(poor.s.coins);
    expect(great.s.reputation).toBe(3);
    expect(poor.s.reputation).toBe(0); // reputation never goes below zero
    expect(great.s.daemons.some((d) => d.id === great.g.id)).toBe(false);
    expect(great.s.completedBookings).toBe(1);
  });
  it("star thresholds and reputation levels", () => {
    expect([starsFor(80), starsFor(50), starsFor(10)]).toEqual([3, 2, 1]);
    expect(careScore(createCareState(T0).daemons[0])).toBeGreaterThan(0);
    expect([0, 10, 25, 100, 500].map(reputationLevel)).toEqual([1, 2, 3, 5, 5]);
    expect(rewardMultiplier(100)).toBeCloseTo(1.4, 5);
  });
});

describe("trainers arriving", () => {
  it("offers appear on schedule and the board never overflows", () => {
    const s = createCareState(T0);
    advanceBookings(s, T0 + 60_000, seeded(1));
    expect(s.offers).toHaveLength(1);
    advanceBookings(s, T0 + 100 * HOUR, seeded(2));
    expect(s.offers.length).toBeLessThanOrEqual(MAX_OFFERS);
    expect(s.nextOfferAt).toBeGreaterThan(T0 + 100 * HOUR);
  });
});

describe("shop and economy", () => {
  it("buying spends coins and adds stock", () => {
    const s = createCareState(T0);
    const coins = s.coins;
    expect(buyFood(s, "sweet_berry", 2).ok).toBe(true);
    expect(s.coins).toBe(coins - 2 * PRICES.sweet_berry);
    expect(s.inventory.sweet_berry).toBe(7);
  });
  it("refuses when too poor and changes nothing", () => {
    const s = createCareState(T0);
    s.coins = 1;
    expect(buyFood(s, "leaf_salad").ok).toBe(false);
    expect(s.coins).toBe(1);
    expect(buyFood(s, "leaf_salad", 0).ok).toBe(false);
  });
  it("never leaves a player with no food and no money", () => {
    const s = createCareState(T0);
    s.coins = 0;
    for (const k of Object.keys(s.inventory)) s.inventory[k as keyof typeof s.inventory] = 0;
    expect(rescueIfBroke(s)).toBe(true);
    expect(buyFood(s, "sweet_berry").ok).toBe(true);
    expect(rescueIfBroke(s)).toBe(false);
  });
});

describe("offline bookings", () => {
  it("a guest whose stay ended while away is paid and gone", () => {
    const s = withOffer();
    acceptOffer(s, s.offers[0].id, T0);
    s.lastSimulatedAt = T0;
    const coins = s.coins;
    const r = simulateGame(s, T0 + 8 * HOUR);
    expect(r.bookingEvents.some((e) => e.type === "completed")).toBe(true);
    expect(r.state.coins).toBeGreaterThan(coins);
    expect(r.state.daemons.every((d) => d.ownership.kind === "resident")).toBe(true);
  });
  it("is deterministic", () => {
    const s = createCareState(T0);
    expect(simulateGame(s, T0 + 24 * HOUR)).toEqual(simulateGame(s, T0 + 24 * HOUR));
  });
});

describe("save v2", () => {
  it("round-trips bookings, offers and economy", () => {
    const s = withOffer();
    acceptOffer(s, s.offers[0].id, T0);
    s.offers.push(makeOffer(s, seeded(3)));
    s.coins = 321;
    s.reputation = 12;
    expect(parseSave(serializeSave(s, T0))).toEqual(s);
  });
  it("migrates a v1 save: guests without bookings become residents, economy gets defaults", () => {
    const v1 = {
      version: 1,
      savedAt: T0,
      state: {
        lastSimulatedAt: T0,
        inventory: { sweet_berry: 2 },
        daemons: [
          { id: "d2", name: "Ember", speciesId: "salamber", ownership: { kind: "guest", owner: "Trainer Mira" }, needs: { hunger: 50, happiness: 50, energy: 50, cleanliness: 50, health: 50 }, affection: 5 },
        ],
      },
    };
    const out = migrate(v1 as never);
    expect(out.version).toBe(2);
    const s = parseSave(JSON.stringify(v1));
    expect(s.daemons[0].ownership).toEqual({ kind: "resident" });
    expect(s.coins).toBe(100);
    expect(s.bookings).toEqual([]);
    expect(s.inventory.sweet_berry).toBe(2);
  });
  it("drops bookings whose guest is missing", () => {
    const s = JSON.parse(serializeSave(createCareState(T0)));
    s.state.bookings = [{ id: "b1", daemonId: "ghost", trainer: "x", startAt: 0, endAt: 1, baseReward: 5 }];
    expect(parseSave(JSON.stringify(s)).bookings).toEqual([]);
  });
});
