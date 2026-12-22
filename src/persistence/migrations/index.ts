import { SaveError } from "../errors";

export const CURRENT_SAVE_VERSION = 4;

/** migrations[n] upgrades a version-n save object to version n + 1 */
export type Migrations = Record<number, (save: Record<string, unknown>) => Record<string, unknown>>;

export const MIGRATIONS: Migrations = {
  // 1 -> 2 (Milestone 7): bookings and economy. v1 guests had no booking, so they become residents.
  1: (s) => {
    const state = (typeof s.state === "object" && s.state !== null ? s.state : {}) as Record<string, unknown>;
    const daemons = Array.isArray(state.daemons)
      ? state.daemons.map((d: unknown) =>
          typeof d === "object" && d !== null ? { ...(d as object), ownership: { kind: "resident" } } : d,
        )
      : state.daemons;
    return { ...s, state: { ...state, daemons, coins: 100, reputation: 0, bookings: [], offers: [], nextId: 1, completedBookings: 0 } };
  },
  // 2 -> 3 (Milestone 8): nursery. Existing daemons are fully grown and ready to breed.
  2: (s) => ({ ...s, state: { ...(s.state as object), eggs: [], bonds: {} } }),
  // 3 -> 4 (Milestone 9): evolution, journal, events. Pets are estimated from affection (about 3 per pet).
  3: (s) => {
    const state = (typeof s.state === "object" && s.state !== null ? s.state : {}) as Record<string, unknown>;
    const daemons = Array.isArray(state.daemons)
      ? state.daemons.map((d: unknown) => {
          if (typeof d !== "object" || d === null) return d;
          const aff = (d as { affection?: unknown }).affection;
          return { ...(d as object), pets: typeof aff === "number" ? Math.round(aff / 3) : 0 };
        })
      : state.daemons;
    return { ...s, state: { ...state, daemons } };
  },
};

export function migrate(save: Record<string, unknown>, migrations: Migrations = MIGRATIONS, target = CURRENT_SAVE_VERSION): Record<string, unknown> {
  let v = save.version;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1) throw new SaveError("Save has no valid version.");
  if (v > target) throw new SaveError(`Save is from a newer version of the game (v${v}).`);
  let cur = save;
  while (v < target) {
    const step = migrations[v];
    if (!step) throw new SaveError(`No migration from save version ${v}.`);
    cur = { ...step(cur), version: v + 1 };
    v += 1;
  }
  return cur;
}
