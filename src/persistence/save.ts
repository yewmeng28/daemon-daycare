import { createDaemon, type Daemon } from "../domain/creatures/daemon";
import { SPECIES, type SpeciesId } from "../domain/creatures/species";
import { FOOD_IDS, createStarterInventory, type Inventory } from "../domain/care/food";
import { clampNeeds } from "../domain/care/needs";
import type { CareState } from "../domain/care/state";
import type { Booking, Offer } from "../domain/bookings/bookings";
import type { Egg } from "../domain/breeding/breeding";
import { createJournal, type Journal, type JournalKind } from "../domain/journal/journal";
import { ALL_FORMS } from "../domain/creatures/species";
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
  base.breedReadyAt = num(raw.breedReadyAt, 0);
  base.pets = Math.max(0, Math.floor(num(raw.pets, 0)));
  if (Array.isArray(raw.parentIds) && raw.parentIds.every((p) => typeof p === "string")) base.parentIds = raw.parentIds as string[];
  if (typeof raw.bornAt === "number" && Number.isFinite(raw.bornAt)) base.bornAt = raw.bornAt;
  if (typeof raw.tint === "number" && Number.isFinite(raw.tint)) base.tint = raw.tint;
  if (Array.isArray(raw.personality) && raw.personality.every((p) => typeof p === "string")) base.personality = raw.personality as string[];
  return base;
}

const KINDS: JournalKind[] = ["discovery", "hatch", "evolution", "booking", "friendship", "event", "milestone"];

function readJournal(raw: unknown): Journal {
  const j = createJournal();
  if (!isObj(raw)) return j;
  const known = new Set(ALL_FORMS.map((f) => f.form.art));
  if (isObj(raw.discovered)) for (const [k, v] of Object.entries(raw.discovered)) if (known.has(k) && typeof v === "number" && Number.isFinite(v)) j.discovered[k] = v;
  if (Array.isArray(raw.entries)) {
    for (const e of raw.entries) {
      if (isObj(e) && typeof e.text === "string" && Number.isFinite(e.at) && KINDS.includes(e.kind as JournalKind)) j.entries.push({ at: e.at as number, kind: e.kind as JournalKind, text: e.text });
    }
  }
  if (isObj(raw.stats)) {
    for (const k of Object.keys(j.stats) as (keyof Journal["stats"])[]) j.stats[k] = Math.max(0, Math.floor(num(raw.stats[k], 0)));
  }
  return j;
}

function readState(raw: unknown): CareState {
  if (!isObj(raw)) throw new SaveError("Save has no game state.");
  if (!Array.isArray(raw.daemons)) throw new SaveError("Save has no daemons list.");
  const inventory: Inventory = createStarterInventory();
  const rawInv = isObj(raw.inventory) ? raw.inventory : {};
  for (const f of FOOD_IDS) inventory[f] = Math.max(0, Math.floor(num(rawInv[f], 0)));
  const daemons = raw.daemons.map(readDaemon);
  const ids = new Set(daemons.map((d) => d.id));
  // a booking whose guest is gone is meaningless; an offer must at least name a real species
  const bookings = (Array.isArray(raw.bookings) ? raw.bookings : []).filter(
    (b): b is Booking => isObj(b) && typeof b.id === "string" && typeof b.daemonId === "string" && ids.has(b.daemonId) && Number.isFinite(b.endAt),
  );
  const offers = (Array.isArray(raw.offers) ? raw.offers : []).filter(
    (o): o is Offer => isObj(o) && typeof o.id === "string" && typeof o.speciesId === "string" && o.speciesId in SPECIES && Number.isFinite(o.durationMs),
  );
  const eggs = (Array.isArray(raw.eggs) ? raw.eggs : []).filter(
    (e): e is Egg =>
      isObj(e) && typeof e.id === "string" && Array.isArray(e.parentIds) && e.parentIds.length === 2 && typeof e.speciesId === "string" &&
      e.speciesId in SPECIES && Number.isFinite(e.hatchAt) && Number.isFinite(e.incubationMs) && Array.isArray(e.personality),
  );
  const bonds: Record<string, number> = {};
  if (isObj(raw.bonds)) for (const [k, v] of Object.entries(raw.bonds)) if (typeof v === "number" && Number.isFinite(v) && v >= 0) bonds[k] = v;
  const journal = readJournal(raw.journal);
  const now = Date.now();
  return {
    daemons,
    inventory,
    lastSimulatedAt: num(raw.lastSimulatedAt, now),
    coins: Math.max(0, Math.floor(num(raw.coins, 0))),
    reputation: Math.max(0, num(raw.reputation, 0)),
    bookings,
    offers,
    nextOfferAt: num(raw.nextOfferAt, now),
    nextId: Math.max(1, Math.floor(num(raw.nextId, 1))),
    completedBookings: Math.max(0, Math.floor(num(raw.completedBookings, 0))),
    eggs: eggs.map((e) => ({ ...e, gift: typeof e.gift === "string" ? e.gift : undefined })),
    bonds,
    journal,
    nextEventAt: num(raw.nextEventAt, now + 30 * 60_000),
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
