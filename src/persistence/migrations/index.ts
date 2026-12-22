import { SaveError } from "../errors";

export const CURRENT_SAVE_VERSION = 1;

/** migrations[n] upgrades a version-n save object to version n + 1 */
export type Migrations = Record<number, (save: Record<string, unknown>) => Record<string, unknown>>;

export const MIGRATIONS: Migrations = {
  // 1: (s) => ({ ...s, version: 2, state: { ...s.state, newField: 0 } }),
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
