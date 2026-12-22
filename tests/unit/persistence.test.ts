import { describe, expect, it } from "vitest";
import { createCareState } from "../../src/domain/care/state";
import { MemoryStore, MAIN_KEY, CORRUPT_KEY } from "../../src/persistence/indexedDb/store";
import { migrate } from "../../src/persistence/migrations";
import { SaveError, parseSave, serializeSave } from "../../src/persistence/save";
import { AutoSaver, loadGame } from "../../src/persistence/boot";

const T0 = 1_700_000_000_000;

describe("save format", () => {
  it("round-trips", () => {
    const s = createCareState(T0);
    s.daemons[0].affection = 42;
    s.inventory.sweet_berry = 2;
    expect(parseSave(serializeSave(s, T0))).toEqual(s);
  });
  it("rejects garbage with SaveError", () => {
    for (const bad of ["", "{", "[]", "42", '{"version":1}', '{"version":1,"state":{}}', '{"version":"x"}']) {
      expect(() => parseSave(bad)).toThrow(SaveError);
    }
  });
  it("rejects unknown species and newer versions", () => {
    const s = JSON.parse(serializeSave(createCareState(T0)));
    s.state.daemons[0].speciesId = "nope";
    expect(() => parseSave(JSON.stringify(s))).toThrow(/species/i);
    expect(() => parseSave(JSON.stringify({ ...s, version: 999 }))).toThrow(/newer/i);
  });
  it("clamps out-of-range values and tolerates missing ones", () => {
    const s = JSON.parse(serializeSave(createCareState(T0)));
    s.state.daemons[0].needs.hunger = 500;
    delete s.state.daemons[0].needs.energy;
    delete s.state.inventory.sea_kelp;
    const out = parseSave(JSON.stringify(s));
    expect(out.daemons[0].needs.hunger).toBe(100);
    expect(out.daemons[0].needs.energy).toBeGreaterThan(0);
    expect(out.inventory.sea_kelp).toBe(0);
  });
});

describe("migrations", () => {
  it("applies each step in order", () => {
    const steps = {
      1: (s: Record<string, unknown>) => ({ ...s, a: 1 }),
      2: (s: Record<string, unknown>) => ({ ...s, b: (s.a as number) + 1 }),
    };
    const out = migrate({ version: 1 }, steps, 3);
    expect(out).toMatchObject({ version: 3, a: 1, b: 2 });
  });
  it("fails clearly when a step is missing", () => {
    expect(() => migrate({ version: 1 }, {}, 2)).toThrow(SaveError);
  });
});

describe("loading", () => {
  it("starts fresh with no save", async () => {
    const r = await loadGame(new MemoryStore(), T0);
    expect(r.care.daemons).toHaveLength(3);
    expect(r.notice).toBeUndefined();
  });
  it("applies offline progression and welcomes the player back", async () => {
    const store = new MemoryStore();
    const s = createCareState(T0);
    await store.put(MAIN_KEY, serializeSave(s, T0));
    const r = await loadGame(store, T0 + 8 * 3600_000);
    expect(r.care.daemons[0].needs.hunger).toBeLessThan(s.daemons[0].needs.hunger);
    expect(r.notice).toMatch(/8h/);
  });
  it("keeps a corrupt save aside and starts a new game", async () => {
    const store = new MemoryStore();
    await store.put(MAIN_KEY, "{not json");
    const r = await loadGame(store, T0);
    expect(r.care.daemons).toHaveLength(3);
    expect(r.notice).toMatch(/could not be read/);
    expect(await store.get(CORRUPT_KEY)).toBe("{not json");
  });
  it("autosaver writes the current state", async () => {
    const store = new MemoryStore();
    const s = createCareState(T0);
    const saver = new AutoSaver(store, () => s, 10, 1_000_000);
    s.inventory.sweet_berry = 1;
    await saver.flush();
    saver.dispose();
    expect(parseSave((await store.get(MAIN_KEY))!).inventory.sweet_berry).toBe(1);
  });
});
