import { describe, expect, it } from "vitest";
import { createDaemon } from "../../src/domain/creatures/daemon";
import { BALANCE, clampNeeds, isRested, tickNeeds, wantsSleep } from "../../src/domain/care/needs";
import { feed, groom, pet, foodReaction } from "../../src/domain/care/actions";
import { consumeItem, createStarterInventory } from "../../src/domain/care/food";

const HOUR = 3600;
const mk = (sp: "borkchoy" | "salamber" | "krambit" = "borkchoy") => createDaemon("t", "T", sp, { kind: "resident" });

describe("need decay", () => {
  it("hunger falls about 8/hour (scaled by species)", () => {
    const d = mk("krambit"); // 0.9x
    const n = tickNeeds(d.needs, d.speciesId, HOUR, false);
    expect(d.needs.hunger - n.hunger).toBeCloseTo(BALANCE.hungerPerHour * 0.9, 5);
  });
  it("happiness, energy and cleanliness decay while awake", () => {
    const d = mk("krambit");
    const n = tickNeeds(d.needs, d.speciesId, HOUR, false);
    expect(n.happiness).toBeLessThan(d.needs.happiness);
    expect(n.energy).toBeLessThan(d.needs.energy);
    expect(n.cleanliness).toBeLessThan(d.needs.cleanliness);
  });
  it("is additive over time (deterministic)", () => {
    const d = mk();
    const a = tickNeeds(tickNeeds(d.needs, d.speciesId, 1800, false), d.speciesId, 1800, false);
    const b = tickNeeds(d.needs, d.speciesId, HOUR, false);
    expect(a.hunger).toBeCloseTo(b.hunger, 5);
  });
  it("sleeping restores energy and slows hunger", () => {
    const d = mk();
    d.needs.energy = 20;
    const n = tickNeeds(d.needs, d.speciesId, HOUR, true);
    expect(n.energy).toBeCloseTo(32, 5);
    expect(d.needs.hunger - n.hunger).toBeLessThan(BALANCE.hungerPerHour);
  });
  it("clamps to 0-100 over long gaps", () => {
    const d = mk();
    const n = tickNeeds(d.needs, d.speciesId, 1000 * HOUR, false);
    for (const v of Object.values(n)) expect(v).toBeGreaterThanOrEqual(0);
    expect(clampNeeds({ ...d.needs, hunger: 150, health: -5 })).toMatchObject({ hunger: 100, health: 0 });
  });
  it("health only drops under neglect and recovers with care", () => {
    const d = mk();
    expect(tickNeeds(d.needs, d.speciesId, HOUR, false).health).toBe(100);
    d.needs.hunger = 5;
    d.needs.health = 50;
    expect(tickNeeds(d.needs, d.speciesId, HOUR, false).health).toBeLessThan(50);
    d.needs.hunger = 80;
    expect(tickNeeds(d.needs, d.speciesId, HOUR, false).health).toBeGreaterThan(50);
  });
  it("sleepiness thresholds", () => {
    const d = mk();
    d.needs.energy = 10;
    expect(wantsSleep(d.needs)).toBe(true);
    d.needs.energy = 96;
    expect(isRested(d.needs)).toBe(true);
  });
});

describe("feeding", () => {
  it("restores hunger, consumes an item and rewards favourites", () => {
    const d = mk();
    const inv = createStarterInventory();
    d.needs.hunger = 30;
    const before = d.needs.happiness;
    const r = feed(d, inv, "sweet_berry");
    expect(r.ok && r.reaction).toBe("favourite");
    expect(d.needs.hunger).toBe(60);
    expect(inv.sweet_berry).toBe(4);
    expect(d.needs.happiness).toBeGreaterThan(before);
    expect(d.affection).toBeGreaterThan(0);
  });
  it("disliked food is worth less and upsets the daemon", () => {
    const d = mk();
    const inv = createStarterInventory();
    d.needs.hunger = 30;
    const before = d.needs.happiness;
    expect(foodReaction(d, "spicy_berry")).toBe("disliked");
    feed(d, inv, "spicy_berry");
    expect(d.needs.hunger).toBe(45);
    expect(d.needs.happiness).toBeLessThan(before);
  });
  it("refuses when out of stock or full, and consumes nothing", () => {
    const d = mk();
    const inv = createStarterInventory();
    d.needs.hunger = 99;
    expect(feed(d, inv, "sweet_berry").ok).toBe(false);
    expect(inv.sweet_berry).toBe(5);
    d.needs.hunger = 10;
    inv.sweet_berry = 0;
    expect(feed(d, inv, "sweet_berry").ok).toBe(false);
    expect(consumeItem(inv, "sweet_berry")).toBe(false);
    expect(inv.sweet_berry).toBe(0);
  });
});

describe("petting and grooming", () => {
  it("petting raises happiness and affection", () => {
    const d = mk();
    d.personality = []; // no personality: neutral reactions
    d.needs.happiness = 50;
    pet(d);
    expect(d.needs.happiness).toBe(56);
    expect(d.affection).toBe(3);
    expect(d.pets).toBe(1);
  });
  it("petting a neglected daemon gives less affection", () => {
    const d = mk();
    d.personality = [];
    d.needs.hunger = 5;
    pet(d);
    expect(d.affection).toBe(1.5);
  });
  it("affection is clamped", () => {
    const d = mk();
    d.affection = 99;
    pet(d);
    expect(d.affection).toBe(100);
  });
  it("grooming restores cleanliness unless already clean", () => {
    const d = mk();
    d.needs.cleanliness = 30;
    expect(groom(d).ok).toBe(true);
    expect(d.needs.cleanliness).toBe(75);
    d.needs.cleanliness = 99;
    expect(groom(d).ok).toBe(false);
  });
});
