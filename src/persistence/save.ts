import { createDaemon, type Daemon } from "../domain/creatures/daemon";
import { SPECIES, type SpeciesId } from "../domain/creatures/species";
import { FOOD_IDS, createStarterInventory, type Inventory } from "../domain/care/food";
import { clampNeeds } from "../domain/care/needs";
import type { CareState } from "../domain/care/state";
import { SaveError } from "./errors";
import { CURRENT_SAVE_VERSION, migrate } from "./migrations";

export { SaveError };

export interface SaveFile {
  version: number;
  savedAt: number;
  state: CareState;
}

export function serializeSave(state: CareState, now = Date.now()): string {
  const file: SaveFile = { version: CURRENT_SAVE_VERSION, savedAt: now, state };
  return JSON.stringify(file);
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number): number => (typeof v === "number" && Number.isFinite(v) ? v : fallback);

function readDaemon(raw: unknown): Daemon {
  if (!isObj(raw)) throw new SaveError("Daemon entry is not an object.");
  const { id, name, speciesId } = raw;
  if (typeof id !== "string" || typeof name !== "string") throw new SaveError("Daemon is missing an id or name.");
  if (typeof speciesId !== "string" || !(speciesId in SPECIES)) throw new SaveError(`Unknown species "${String(speciesId)}".`);
  const base = createDaemon(id, name, speciesId as SpeciesId, { kind: "resident" });
  const own = raw.ownership;
  if (isObj(own) && own.kind === "guest" && typeof own.owner === "string") base.ownership = { kind: "guest", owner: own.owner };
  const n = isObj(raw.needs) ? raw.needs : {};
  base.needs = clampNeeds({
    hunger: num(n.hunger, base.needs.hunger),
    happiness: num(n.happiness, base.needs.happiness),
    energy: num(n.energy, base.needs.energy),
    cleanliness: num(n.cleanliness, base.needs.cleanliness),
    health: num(n.health, base.needs.health),
  });
  base.affection = Math.min(100, Math.max(0, num(raw.affection, 0)));
  base.ageDays = Math.max(0, num(raw.ageDays, 1));
  base.status = raw.status === "sleeping" ? "sleeping" : "active";
  if (Array.isArray(raw.personality) && raw.personality.every((p) => typeof p === "string")) base.personality = raw.personality as string[];
  return base;
}

function readState(raw: unknown): CareState {
  if (!isObj(raw)) throw new SaveError("Save has no game state.");
  if (!Array.isArray(raw.daemons)) throw new SaveError("Save has no daemons list.");
  const inventory: Inventory = createStarterInventory();
  const rawInv = isObj(raw.inventory) ? raw.inventory : {};
  for (const f of FOOD_IDS) inventory[f] = Math.max(0, Math.floor(num(rawInv[f], 0)));
  return {
    daemons: raw.daemons.map(readDaemon),
    inventory,
    lastSimulatedAt: num(raw.lastSimulatedAt, Date.now()),
  };
}

/** Parse, migrate and validate a save. Throws SaveError (never anything else) for bad data. */
export function parseSave(json: string): CareState {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new SaveError("Save data is not valid JSON.");
  }
  if (!isObj(raw)) throw new SaveError("Save data is not an object.");
  const migrated = migrate(raw);
  return readState(migrated.state);
}
