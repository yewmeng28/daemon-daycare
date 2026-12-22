import { describe, expect, it } from "vitest";
import { createCareState, type CareState } from "../../src/domain/care/state";
import {
  BREEDING, addBond, bondSeconds, breedSupervised, compatible, eligibility, hatchDueEggs, naturalBreeding, successChance, warmEgg,
} from "../../src/domain/breeding/breeding";
import { createDaemon } from "../../src/domain/creatures/daemon";
import { seeded, simulateGame } from "../../src/domain/simulation/simulate";
import { parseSave, serializeSave } from "../../src/persistence/save";

const T0 = 1_700_000_000_000;
const HOUR = 3600_000;
const always = () => 0; // rng that always rolls "success"
const never = () => 0.999;

function nursery(): CareState {
  const s = createCareState(T0);
  s.daemons.forEach((d) => (d.ageDays = 10)); // Pak (borkchoy), Ember (salamber), Clicky (krambit)
  return s;
}
const [PAK, EMBER, CLICKY] = ["d1", "d2", "d3"];
const get = (s: CareState, id: string) => s.daemons.find((d) => d.id === id)!;

describe("eligibility", () => {
  it("accepts two adult, healthy, compatible residents", () => {
    const s = nursery();
    expect(eligibility(s, get(s, PAK), get(s, EMBER), T0).ok).toBe(true);
  });
  it("rejects incompatible species, the same daemon, juveniles, guests, cooldowns, sickness and a full nursery", () => {
    const s = nursery();
    const [a, b, c] = [get(s, PAK), get(s, EMBER), get(s, CLICKY)];
    expect(compatible(a, c)).toBe(false);
    expect(eligibility(s, a, c, T0).reason).toMatch(/compatible/);
    expect(eligibility(s, a, a, T0).ok).toBe(false);
    b.ageDays = 0.5;
    expect(eligibility(s, a, b, T0).reason).toMatch(/young/);
    b.ageDays = 10;
    b.breedReadyAt = T0 + HOUR;
    expect(eligibility(s, a, b, T0).reason).toMatch(/rest/);
    b.breedReadyAt = 0;
    b.needs.hunger = 5;
    expect(eligibility(s, a, b, T0).reason).toMatch(/well/);
    b.needs.hunger = 80;
    b.ownership = { kind: "guest", owner: "x" };
    expect(eligibility(s, a, b, T0).reason).toMatch(/resident/);
    b.ownership = { kind: "resident" };
    s.eggs = Array.from({ length: BREEDING.maxEggs }, (_, i) => ({ id: `x${i}` }) as never);
    expect(eligibility(s, a, b, T0).reason).toMatch(/full/);
  });
});

describe("supervised breeding", () => {
  it("success makes an egg, records parents, charges the fee and puts both parents on cooldown", () => {
    const s = nursery();
    const r = breedSupervised(s, PAK, EMBER, T0, always);
    expect(r.ok).toBe(true);
    expect(s.eggs).toHaveLength(1);
    expect(s.eggs[0].parentIds).toEqual([PAK, EMBER]);
    expect(s.eggs[0].hatchAt).toBe(T0 + BREEDING.incubationMs);
    expect([PAK, EMBER]).toContain(s.eggs[0].parentIds[0]);
    expect(s.coins).toBe(100 - BREEDING.fee);
    expect(get(s, PAK).breedReadyAt).toBe(T0 + BREEDING.cooldownMs);
    expect(breedSupervised(s, PAK, EMBER, T0, always).ok).toBe(false); // cooldown
  });
  it("can fail without charging, and then only rests briefly", () => {
    const s = nursery();
    const r = breedSupervised(s, PAK, EMBER, T0, never);
    expect(r.ok).toBe(false);
    expect(s.eggs).toHaveLength(0);
    expect(s.coins).toBe(100);
    expect(get(s, PAK).breedReadyAt).toBe(T0 + BREEDING.failedCooldownMs);
  });
  it("needs the fee", () => {
    const s = nursery();
    s.coins = 3;
    expect(breedSupervised(s, PAK, EMBER, T0, always).message).toMatch(/fee/);
  });
  it("success chance rises with mood and affection, within 40-90%", () => {
    const a = createDaemon("a", "A", "borkchoy", { kind: "resident" });
    const b = createDaemon("b", "B", "borkchoy", { kind: "resident" });
    a.needs.happiness = b.needs.happiness = 0;
    expect(successChance(a, b)).toBeCloseTo(0.4, 5);
    a.needs.happiness = b.needs.happiness = 100;
    a.affection = b.affection = 100;
    expect(successChance(a, b)).toBeCloseTo(0.9, 5);
  });
  it("offspring inherit species and personality from the parents only", () => {
    const s = nursery();
    for (let i = 0; i < 30; i++) {
      const t = nursery();
      breedSupervised(t, PAK, EMBER, T0, seeded(i + 1));
      const egg = t.eggs[0];
      if (!egg) continue;
      expect(["borkchoy", "salamber"]).toContain(egg.speciesId);
      const pool = [...get(t, PAK).personality, ...get(t, EMBER).personality];
      egg.personality.forEach((p) => expect(pool).toContain(p));
    }
    expect(s.eggs).toHaveLength(0);
  });
});

describe("eggs and hatching", () => {
  it("an egg hatches into a resident baby with recorded parentage once incubation is over", () => {
    const s = nursery();
    breedSupervised(s, PAK, EMBER, T0, always);
    expect(hatchDueEggs(s, T0 + HOUR, always)).toEqual([]);
    const ev = hatchDueEggs(s, T0 + 5 * HOUR, always);
    expect(ev).toHaveLength(1);
    const baby = s.daemons[s.daemons.length - 1];
    expect(s.eggs).toHaveLength(0);
    expect(baby).toMatchObject({ ageDays: 0, parentIds: [PAK, EMBER], ownership: { kind: "resident" } });
    expect(baby.bornAt).toBe(T0 + BREEDING.incubationMs);
  });
  it("warming speeds incubation, but only now and then", () => {
    const s = nursery();
    breedSupervised(s, PAK, EMBER, T0, always);
    const id = s.eggs[0].id;
    expect(warmEgg(s, id, T0 + 1000).ok).toBe(true);
    expect(s.eggs[0].hatchAt).toBe(T0 + BREEDING.incubationMs * 0.9);
    expect(warmEgg(s, id, T0 + 2000).ok).toBe(false);
    expect(warmEgg(s, id, T0 + 2000 + BREEDING.warmEveryMs).ok).toBe(true);
    expect(warmEgg(s, "nope", T0).ok).toBe(false);
  });
  it("hatched babies are not adults until they grow up", () => {
    const s = nursery();
    breedSupervised(s, PAK, EMBER, T0, always);
    hatchDueEggs(s, T0 + 5 * HOUR, always);
    const baby = s.daemons[s.daemons.length - 1];
    expect(eligibility(s, baby, get(s, PAK), T0 + 5 * HOUR).reason).toMatch(/young|rest/);
  });
});

describe("natural breeding", () => {
  it("needs a bond built by time together", () => {
    const s = nursery();
    expect(naturalBreeding(s, T0, 1000, always)).toEqual([]);
    addBond(s, PAK, EMBER, BREEDING.bondNeeded);
    expect(bondSeconds(s, EMBER, PAK)).toBe(BREEDING.bondNeeded); // order does not matter
    const ev = naturalBreeding(s, T0, 1000, always);
    expect(ev).toEqual([{ type: "egg", parents: ["Pak", "Ember"], natural: true }]);
    expect(s.eggs).toHaveLength(1);
    expect(bondSeconds(s, PAK, EMBER)).toBe(0);
  });
  it("is occasional: a short moment rarely produces an egg", () => {
    let eggs = 0;
    for (let i = 0; i < 200; i++) {
      const s = nursery();
      addBond(s, PAK, EMBER, BREEDING.bondNeeded);
      eggs += naturalBreeding(s, T0, 1 / 3600, seeded(i + 1)).length;
    }
    expect(eggs).toBeLessThan(10);
  });
  it("does not happen for unhappy or incompatible pairs", () => {
    const s = nursery();
    addBond(s, PAK, EMBER, BREEDING.bondNeeded);
    addBond(s, PAK, CLICKY, BREEDING.bondNeeded);
    get(s, EMBER).needs.happiness = 10;
    expect(naturalBreeding(s, T0, 1000, always)).toEqual([]);
  });
});

describe("offline", () => {
  it("eggs hatch and daemons age while the game is closed", () => {
    const s = nursery();
    breedSupervised(s, PAK, EMBER, T0, always);
    s.lastSimulatedAt = T0;
    const r = simulateGame(s, T0 + 24 * HOUR);
    expect(r.breedingEvents.some((e) => e.type === "hatched")).toBe(true);
    expect(r.state.eggs).toHaveLength(0);
    expect(r.state.daemons.find((d) => d.id === PAK)!.ageDays).toBeCloseTo(11, 3);
  });
  it("round-trips through the save format", () => {
    const s = nursery();
    breedSupervised(s, PAK, EMBER, T0, always);
    addBond(s, PAK, CLICKY, 99);
    s.daemons[0].tint = 0xffc8e0;
    expect(parseSave(serializeSave(s, T0))).toEqual(s);
  });
});
