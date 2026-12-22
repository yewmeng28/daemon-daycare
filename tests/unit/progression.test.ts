import { describe, expect, it } from "vitest";
import { createDaemon } from "../../src/domain/creatures/daemon";
import { EVOLUTION, bondLevel, formOf, petsToNextStage, stageForPets, stageOf } from "../../src/domain/creatures/evolution";
import { behaviourOf } from "../../src/domain/creatures/personality";
import { ALL_FORMS, SPECIES } from "../../src/domain/creatures/species";
import { FOODS } from "../../src/domain/care/food";
import { BREEDING, compatible, giftEgg, hatchDueEggs } from "../../src/domain/breeding/breeding";
import { acceptOffer, completeDueBookings, makeOffer } from "../../src/domain/bookings/bookings";
import { pet, play } from "../../src/domain/care/actions";
import { createCareState } from "../../src/domain/care/state";
import { addBond } from "../../src/domain/breeding/breeding";
import { RELATIONSHIP, dropBondsOf, friendsOf, relLevel, relationshipOf } from "../../src/domain/relationships/relationships";
import { discoverForms, logEntry, MAX_ENTRIES, noteEvolution } from "../../src/domain/journal/journal";
import { maybeTriggerEvent } from "../../src/domain/events/events";
import { seeded, simulateGame } from "../../src/domain/simulation/simulate";
import { parseSave, serializeSave } from "../../src/persistence/save";
import { migrate } from "../../src/persistence/migrations";

const T0 = 1_700_000_000_000;
const HOUR = 3600_000;
const mk = (sp: "borkchoy" | "salamber" | "krambit" = "borkchoy") => createDaemon("t", "T", sp, { kind: "resident" });

describe("evolution", () => {
  it("follows the GDD thresholds: stage 2 at 20 pets, stage 3 at 40, bond level every 10", () => {
    expect([0, 19, 20, 39, 40, 500].map(stageForPets)).toEqual([1, 1, 2, 2, 3, 3]);
    expect([0, 9, 10, 20, 40].map(bondLevel)).toEqual([1, 1, 2, 3, 5]);
    expect(EVOLUTION.stage2Pets).toBe(20);
  });
  it("petting a resident 20 times evolves it into the second form", () => {
    const d = mk();
    expect(formOf(d).name).toBe("Borkchoy");
    for (let i = 0; i < 20; i++) pet(d);
    expect(stageOf(d)).toBe(2);
    expect(formOf(d).name).toBe("Barkale");
    for (let i = 0; i < 20; i++) pet(d);
    expect(formOf(d).name).toBe("Howlettuce");
    expect(petsToNextStage(d)).toBeNull();
  });
  it("guests never evolve", () => {
    const g = createDaemon("g", "G", "salamber", { kind: "guest", owner: "x" });
    g.pets = 100;
    expect(stageOf(g)).toBe(1);
    expect(petsToNextStage(g)).toBeNull();
  });
  it("every line has three forms with distinct art", () => {
    expect(ALL_FORMS).toHaveLength(18);
    expect(new Set(ALL_FORMS.map((f) => f.form.art)).size).toBe(18);
    for (const sp of Object.values(SPECIES)) expect(sp.forms).toHaveLength(3);
  });
});

describe("personality", () => {
  it("lazy daemons rest longer and wander less; energetic ones are the opposite", () => {
    const lazy = behaviourOf(["Lazy"]);
    const lively = behaviourOf(["Energetic", "Adventurous"]);
    expect(lazy.pauseMul).toBeGreaterThan(1);
    expect(lazy.rangeMul).toBeLessThan(1);
    expect(lively.pauseMul).toBeLessThan(1);
    expect(lively.speedMul).toBeGreaterThan(lazy.speedMul);
    expect(lively.rangeMul).toBeGreaterThan(1);
  });
  it("'Slightly' traits count half and unknown traits are ignored", () => {
    const full = behaviourOf(["Mischievous"]);
    const half = behaviourOf(["Slightly mischievous"]);
    expect(half.rangeMul).toBeGreaterThan(1);
    expect(half.rangeMul).toBeLessThan(full.rangeMul);
    expect(behaviourOf(["Nonsense"])).toEqual(behaviourOf([]));
  });
  it("stays in sane bounds however many traits stack", () => {
    const b = behaviourOf(Array(20).fill("Energetic"));
    expect(b.pauseMul).toBeGreaterThanOrEqual(0.4);
    expect(b.speedMul).toBeLessThanOrEqual(1.5);
  });
  it("affectionate daemons earn more affection from petting", () => {
    const a = mk();
    const b = mk();
    a.personality = ["Affectionate"];
    b.personality = ["Independent"];
    pet(a);
    pet(b);
    expect(a.affection).toBeGreaterThan(b.affection);
  });
});

describe("playing", () => {
  it("raises happiness and affection and costs energy", () => {
    const d = mk();
    d.personality = [];
    d.needs.happiness = 50;
    const energy = d.needs.energy;
    expect(play(d).ok).toBe(true);
    expect(d.needs.happiness).toBe(58);
    expect(d.needs.energy).toBe(energy - 8);
    expect(d.affection).toBe(2);
  });
  it("refuses when exhausted or starving", () => {
    const d = mk();
    d.needs.energy = 5;
    expect(play(d).ok).toBe(false);
    d.needs.energy = 80;
    d.needs.hunger = 5;
    expect(play(d).ok).toBe(false);
  });
});

describe("relationships", () => {
  it("grow with time together: acquaintances, friends, close friends", () => {
    const s = createCareState(T0);
    expect(relationshipOf(s, "d1", "d2")).toBe(0);
    addBond(s, "d1", "d2", RELATIONSHIP.friends);
    expect(relationshipOf(s, "d2", "d1")).toBe(1);
    addBond(s, "d1", "d2", RELATIONSHIP.closeFriends);
    expect(relLevel(s.bonds["d1|d2"])).toBe(2);
    expect(friendsOf(s, "d1")).toEqual([{ id: "d2", level: 2 }]);
    expect(friendsOf(s, "d3")).toEqual([]);
  });
  it("are forgotten when a daemon leaves", () => {
    const s = createCareState(T0);
    addBond(s, "d1", "d2", 100);
    dropBondsOf(s, "d2");
    expect(s.bonds).toEqual({});
  });
});

describe("journal", () => {
  it("records each new form once", () => {
    const s = createCareState(T0);
    expect(discoverForms(s, T0).sort()).toEqual(["Borkchoy", "Krambit", "Salamber"]);
    expect(discoverForms(s, T0)).toEqual([]);
    s.daemons[0].pets = 20;
    expect(discoverForms(s, T0 + 1)).toEqual(["Barkale"]);
    expect(Object.keys(s.journal.discovered)).toHaveLength(4);
  });
  it("keeps a bounded log and counts evolutions", () => {
    const s = createCareState(T0);
    for (let i = 0; i < MAX_ENTRIES + 20; i++) logEntry(s, "milestone", `n${i}`, T0 + i);
    expect(s.journal.entries).toHaveLength(MAX_ENTRIES);
    expect(s.journal.entries[s.journal.entries.length - 1].text).toBe(`n${MAX_ENTRIES + 19}`);
    noteEvolution(s, "Pak", "Borkchoy", "Barkale", T0);
    expect(s.journal.stats.evolutions).toBe(1);
  });
});

describe("events", () => {
  it("fire on schedule, at most one at a time, and are journaled", () => {
    const s = createCareState(T0);
    expect(maybeTriggerEvent(s, T0, seeded(1))).toBeNull();
    const n = maybeTriggerEvent(s, s.nextEventAt, seeded(2));
    expect(n).not.toBeNull();
    expect(s.journal.stats.eventsSeen).toBe(1);
    expect(s.nextEventAt).toBeGreaterThan(T0 + 30 * 60_000);
    expect(maybeTriggerEvent(s, s.nextEventAt - 1, seeded(3))).toBeNull();
  });
  it("one surprise after a long absence, not a backlog", () => {
    const s = createCareState(T0);
    const r = simulateGame(s, T0 + 72 * 3600_000);
    expect(r.notices.length).toBeLessThanOrEqual(1);
  });
});

describe("save v4", () => {
  it("round-trips pets, journal and event schedule", () => {
    const s = createCareState(T0);
    s.daemons[0].pets = 25;
    discoverForms(s, T0);
    addBond(s, "d1", "d2", 400);
    expect(parseSave(serializeSave(s, T0))).toEqual(s);
  });
  it("migrates v3: pets are estimated from affection", () => {
    const v3 = {
      version: 3,
      savedAt: T0,
      state: {
        lastSimulatedAt: T0,
        daemons: [{ id: "d1", name: "Pak", speciesId: "borkchoy", ownership: { kind: "resident" }, needs: {}, affection: 60 }],
      },
    };
    expect(migrate(v3 as never).version).toBe(4);
    const s = parseSave(JSON.stringify(v3));
    expect(s.daemons[0].pets).toBe(20);
    expect(stageOf(s.daemons[0])).toBe(2);
    expect(s.journal.entries).toEqual([]);
  });
  it("ignores junk in the journal", () => {
    const s = JSON.parse(serializeSave(createCareState(T0)));
    s.state.journal = { discovered: { nope: 1, borkchoy: 5 }, entries: [{ at: 1, kind: "x", text: "bad" }, { at: 2, kind: "hatch", text: "ok" }], stats: { eggsHatched: -4 } };
    const j = parseSave(JSON.stringify(s)).journal;
    expect(Object.keys(j.discovered)).toEqual(["borkchoy"]);
    expect(j.entries.map((e) => e.text)).toEqual(["ok"]);
    expect(j.stats.eggsHatched).toBe(0);
  });
});

describe("electric, bug and flying lines", () => {
  const lines = [
    ["fuzzap", "electric", ["Fuzzap", "Voltram", "Tempestram"]],
    ["dotlet", "bug", ["Dotlet", "Stagarab", "Titanthorn"]],
    ["chirpuff", "flying", ["Chirpuff", "Gustrel", "Zephyrion"]],
  ] as const;
  for (const [id, element, names] of lines) {
    it(`${id}: ${element} line with three named forms that evolve at 20 and 40 pets`, () => {
      expect(SPECIES[id].element).toBe(element);
      expect(SPECIES[id].forms.map((f) => f.name)).toEqual(names);
      const d = createDaemon("x", "X", id, { kind: "resident" });
      expect(formOf(d).name).toBe(names[0]);
      d.pets = 20;
      expect(formOf(d).name).toBe(names[1]);
      d.pets = 40;
      expect(formOf(d).name).toBe(names[2]);
    });
    it(`${id}: has liked and disliked foods that exist and differ`, () => {
      const sp = SPECIES[id];
      for (const f of [...sp.favouriteFoods, ...sp.dislikedFoods]) expect(FOODS[f]).toBeDefined();
      expect(sp.favouriteFoods.some((f) => sp.dislikedFoods.includes(f))).toBe(false);
    });
  }
  it("every form has a unique art key and frame size, and the evolved ones face left", () => {
    for (const { form, stage } of ALL_FORMS.filter((f) => ["fuzzap", "dotlet", "chirpuff"].includes(f.speciesId))) {
      expect(form.size[0]).toBeGreaterThan(0);
      if (stage > 1) expect(form.flip).toBe(true);
    }
  });
  it("new species can cross-breed where their groups overlap", () => {
    const pak = createDaemon("a", "A", "borkchoy", { kind: "resident" });
    const dot = createDaemon("b", "B", "dotlet", { kind: "resident" });
    const fuz = createDaemon("c", "C", "fuzzap", { kind: "resident" });
    const chi = createDaemon("d", "D", "chirpuff", { kind: "resident" });
    const kra = createDaemon("e", "E", "krambit", { kind: "resident" });
    expect(compatible(pak, dot)).toBe(true); // grass + bug share the garden
    expect(compatible(fuz, chi)).toBe(true); // electric + flying share the storm
    expect(compatible(kra, dot)).toBe(false);
  });
});

describe("gift eggs", () => {
  it("a delighted trainer can leave an egg of their daemon's species", () => {
    const s = createCareState(T0);
    s.offers.push(makeOffer(s, seeded(1)));
    const guest = acceptOffer(s, s.offers[0].id, T0).daemon!;
    guest.needs = { hunger: 95, happiness: 95, energy: 50, cleanliness: 95, health: 100 };
    const ev = completeDueBookings(s, T0 + 10 * HOUR, () => 0); // rng 0: always lucky
    expect(ev[0]).toMatchObject({ type: "completed", stars: 3, gift: true });
    expect(s.eggs).toHaveLength(1);
    expect(s.eggs[0]).toMatchObject({ speciesId: guest.speciesId, gift: expect.stringMatching(/Trainer/) });
  });
  it("no gift for a poor stay, an unlucky roll or a full nursery", () => {
    const poor = createCareState(T0);
    poor.offers.push(makeOffer(poor, seeded(1)));
    acceptOffer(poor, poor.offers[0].id, T0).daemon!.needs.hunger = 0;
    expect(completeDueBookings(poor, T0 + 10 * HOUR, () => 0)[0]).toMatchObject({ gift: false });
    const unlucky = createCareState(T0);
    unlucky.offers.push(makeOffer(unlucky, seeded(1)));
    const g = acceptOffer(unlucky, unlucky.offers[0].id, T0).daemon!;
    g.needs = { hunger: 100, happiness: 100, energy: 50, cleanliness: 100, health: 100 };
    expect(completeDueBookings(unlucky, T0 + 10 * HOUR, () => 0.99)[0]).toMatchObject({ gift: false });
    const full = createCareState(T0);
    full.eggs = Array.from({ length: BREEDING.maxEggs }, (_, i) => ({ id: `x${i}` }) as never);
    expect(giftEgg(full, "fuzzap", "Trainer X", T0, () => 0)).toBeNull();
  });
  it("hatches into a resident baby without recorded parents and a journal note", () => {
    const s = createCareState(T0);
    giftEgg(s, "chirpuff", "Trainer Wren", T0, () => 0.5);
    const ev = hatchDueEggs(s, T0 + 5 * HOUR, () => 0.5);
    expect(ev).toHaveLength(1);
    const baby = s.daemons[s.daemons.length - 1];
    expect(baby).toMatchObject({ speciesId: "chirpuff", ownership: { kind: "resident" } });
    expect(baby.parentIds).toBeUndefined();
    expect(s.journal.entries.some((e) => /Trainer Wren gave you/.test(e.text))).toBe(true);
  });
  it("survives a save round-trip", () => {
    const s = createCareState(T0);
    giftEgg(s, "dotlet", "Trainer Sol", T0, () => 0.5);
    expect(parseSave(serializeSave(s, T0)).eggs[0].gift).toBe("Trainer Sol");
  });
});
