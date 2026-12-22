import { createDaemon, type Daemon } from "../creatures/daemon";
import { SPECIES } from "../creatures/species";
import type { Rng } from "../creatures/wander";
import type { CareState } from "../care/state";
import { MAX_DAEMONS } from "../limits";
import { logEntry } from "../journal/journal";

const MIN = 60_000;
const HOUR = 60 * MIN;

/** provisional values, all in real time (shortened by `timeScale` for playtesting) */
export const BREEDING = {
  adultAgeDays: 2,
  cooldownMs: 12 * HOUR,
  failedCooldownMs: 1 * HOUR,
  incubationMs: 4 * HOUR,
  warmGainFraction: 0.1,
  warmEveryMs: 30 * MIN,
  fee: 25,
  maxEggs: 3,
  /** seconds spent together before a pair may breed naturally */
  bondNeeded: 10 * 60,
  /** chance per hour that an eligible, bonded pair breeds on its own */
  naturalPerHour: 0.3,
  minHappiness: 60,
  minHunger: 30,
  minHealth: 40,
  nearPx: 60,
};

export interface Egg {
  id: string;
  parentIds: [string, string];
  /** what will hatch, decided when the egg is made */
  speciesId: Daemon["speciesId"];
  personality: string[];
  tint?: number;
  createdAt: number;
  incubationMs: number;
  hatchAt: number;
  nextWarmAt: number;
  /** set for an egg a trainer gave you as thanks (the parents are not in the daycare) */
  gift?: string;
}

export type BreedingEvent =
  | { type: "egg"; parents: [string, string]; natural: boolean }
  | { type: "hatched"; name: string; daemonId: string; speciesId: Daemon["speciesId"] };

export const HATCHLING_NAMES = ["Button", "Truffle", "Peep", "Mochi", "Sesame", "Pickle", "Noodle", "Bean", "Dumpling", "Olive", "Pudding", "Sprig"];

export const isResident = (d: Daemon): boolean => d.ownership.kind === "resident";
export const isAdult = (d: Daemon): boolean => d.ageDays >= BREEDING.adultAgeDays;
export const bondKey = (a: string, b: string): string => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const bondSeconds = (s: CareState, a: string, b: string): number => s.bonds[bondKey(a, b)] ?? 0;

export function compatible(a: Daemon, b: Daemon): boolean {
  const ga = SPECIES[a.speciesId].breedingGroups;
  return SPECIES[b.speciesId].breedingGroups.some((g) => ga.includes(g));
}

export interface Eligibility {
  ok: boolean;
  reason: string;
}

/** The breeding rules shared by supervised and natural breeding (no relationship requirement here). */
export function eligibility(s: CareState, a: Daemon, b: Daemon, now: number): Eligibility {
  const no = (reason: string): Eligibility => ({ ok: false, reason });
  if (a.id === b.id) return no("Pick two different Daemons.");
  if (!isResident(a) || !isResident(b)) return no("Only residents can breed.");
  for (const d of [a, b]) {
    if (!isAdult(d)) return no(`${d.name} is still too young.`);
    if (d.breedReadyAt > now) return no(`${d.name} needs a rest first.`);
    if (d.needs.hunger < BREEDING.minHunger || d.needs.health < BREEDING.minHealth) return no(`${d.name} is not well enough.`);
  }
  if (!compatible(a, b)) return no("These species are not compatible.");
  if (s.eggs.length >= BREEDING.maxEggs) return no("The nursery is full.");
  return { ok: true, reason: "" };
}

/** Supervised breeding is never a sure thing: 40% to 90% depending on mood and bond. */
export function successChance(a: Daemon, b: Daemon): number {
  const mood = (a.needs.happiness + b.needs.happiness) / 200;
  const love = (a.affection + b.affection) / 200;
  return Math.min(0.9, 0.4 + 0.3 * mood + 0.2 * love);
}

function inheritTint(a: Daemon, b: Daemon, rng: Rng): number | undefined {
  const parents = [a.tint, b.tint].filter((t): t is number => t !== undefined);
  if (parents.length && rng() < 0.7) return parents[Math.floor(rng() * parents.length)];
  if (rng() < 0.15) return [0xffc8e0, 0xc8e8ff, 0xfff0a0, 0xd0ffc0][Math.floor(rng() * 4)];
  return undefined;
}

/** Offspring take the species of either parent and a mix of both parents' personalities. Deliberately simple. */
function makeEgg(s: CareState, a: Daemon, b: Daemon, now: number, rng: Rng, timeScale: number): Egg {
  const pool = [...new Set([...a.personality, ...b.personality])];
  const personality: string[] = [];
  while (personality.length < Math.min(3, pool.length)) {
    const t = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    personality.push(t);
  }
  const incubationMs = BREEDING.incubationMs / timeScale;
  return {
    id: `e${s.nextId++}`,
    parentIds: [a.id, b.id],
    speciesId: (rng() < 0.5 ? a : b).speciesId,
    personality,
    tint: inheritTint(a, b, rng),
    createdAt: now,
    incubationMs,
    hatchAt: now + incubationMs,
    nextWarmAt: now,
  };
}

/** Chance that a trainer leaves a gift egg after a 3-star stay. */
export const GIFT_EGG_CHANCE = 0.35;

/** An egg given by a trainer: the species of the guest they left with you. Null if the nursery is full. Mutates `s`. */
export function giftEgg(s: CareState, speciesId: Egg["speciesId"], trainer: string, now: number, rng: Rng, timeScale = 1): Egg | null {
  if (s.eggs.length >= BREEDING.maxEggs) return null;
  const incubationMs = BREEDING.incubationMs / timeScale;
  const egg: Egg = {
    id: `e${s.nextId++}`,
    parentIds: ["", ""],
    speciesId,
    personality: [...SPECIES[speciesId].personality].sort(() => rng() - 0.5).slice(0, 3),
    tint: rng() < 0.15 ? 0xfff0a0 : undefined,
    createdAt: now,
    incubationMs,
    hatchAt: now + incubationMs,
    nextWarmAt: now,
    gift: trainer,
  };
  s.eggs.push(egg);
  return egg;
}

function restParents(a: Daemon, b: Daemon, now: number, ms: number): void {
  a.breedReadyAt = b.breedReadyAt = now + ms;
}

export interface BreedResult {
  ok: boolean;
  message: string;
  egg?: Egg;
}

/** Nursery breeding chosen by the player. Mutates `s`. */
export function breedSupervised(s: CareState, aId: string, bId: string, now: number, rng: Rng, timeScale = 1): BreedResult {
  const a = s.daemons.find((d) => d.id === aId);
  const b = s.daemons.find((d) => d.id === bId);
  if (!a || !b) return { ok: false, message: "Pick two Daemons." };
  const check = eligibility(s, a, b, now);
  if (!check.ok) return { ok: false, message: check.reason };
  if (s.coins < BREEDING.fee) return { ok: false, message: `The nursery fee is ${BREEDING.fee} coins.` };
  if (rng() >= successChance(a, b)) {
    restParents(a, b, now, BREEDING.failedCooldownMs / timeScale);
    return { ok: false, message: `${a.name} and ${b.name} were not in the mood. Try again later (no fee charged).` };
  }
  s.coins -= BREEDING.fee;
  restParents(a, b, now, BREEDING.cooldownMs / timeScale);
  s.bonds[bondKey(a.id, b.id)] = 0;
  const egg = makeEgg(s, a, b, now, rng, timeScale);
  s.eggs.push(egg);
  return { ok: true, message: `${a.name} and ${b.name} have a new egg!`, egg };
}

/** Keep an egg warm: shaves a tenth off the incubation, at most once per half hour. */
export function warmEgg(s: CareState, eggId: string, now: number, timeScale = 1): { ok: boolean; message: string } {
  const egg = s.eggs.find((e) => e.id === eggId);
  if (!egg) return { ok: false, message: "That egg is gone." };
  if (now < egg.nextWarmAt) return { ok: false, message: "The egg is already warm. Check back later." };
  egg.hatchAt = Math.max(now, egg.hatchAt - egg.incubationMs * BREEDING.warmGainFraction);
  egg.nextWarmAt = now + BREEDING.warmEveryMs / timeScale;
  return { ok: true, message: "You keep the egg cosy and warm." };
}

/** Time spent together builds the relationship that natural breeding needs. */
export function addBond(s: CareState, aId: string, bId: string, seconds: number): void {
  const k = bondKey(aId, bId);
  s.bonds[k] = Math.min(BREEDING.bondNeeded * 2, (s.bonds[k] ?? 0) + seconds);
}

/**
 * Pairs that spend time together may breed on their own, occasionally. `hours` is the time covered since
 * the last call (tiny per tick, large when catching up offline). Mutates `s`.
 */
export function naturalBreeding(s: CareState, now: number, hours: number, rng: Rng, timeScale = 1): BreedingEvent[] {
  const events: BreedingEvent[] = [];
  const chance = 1 - Math.pow(1 - BREEDING.naturalPerHour, hours);
  const residents = s.daemons.filter(isResident);
  for (let i = 0; i < residents.length; i++) {
    for (let j = i + 1; j < residents.length; j++) {
      const a = residents[i];
      const b = residents[j];
      if (bondSeconds(s, a.id, b.id) < BREEDING.bondNeeded) continue;
      if (a.needs.happiness < BREEDING.minHappiness || b.needs.happiness < BREEDING.minHappiness) continue;
      if (!eligibility(s, a, b, now).ok) continue;
      if (rng() >= chance) continue;
      restParents(a, b, now, BREEDING.cooldownMs / timeScale);
      s.bonds[bondKey(a.id, b.id)] = 0;
      s.eggs.push(makeEgg(s, a, b, now, rng, timeScale));
      events.push({ type: "egg", parents: [a.name, b.name], natural: true });
    }
  }
  return events;
}

/** Hatch every egg that is ready (waits while the daycare is full). Mutates `s`. */
export function hatchDueEggs(s: CareState, now: number, rng: Rng): BreedingEvent[] {
  const events: BreedingEvent[] = [];
  for (const egg of [...s.eggs]) {
    if (egg.hatchAt > now || s.daemons.length >= MAX_DAEMONS) continue;
    const baby = createDaemon(`h${s.nextId++}`, HATCHLING_NAMES[Math.floor(rng() * HATCHLING_NAMES.length)], egg.speciesId, { kind: "resident" }, 0);
    baby.personality = egg.personality;
    if (!egg.gift) baby.parentIds = [...egg.parentIds];
    baby.bornAt = egg.hatchAt;
    baby.tint = egg.tint;
    baby.needs = { hunger: 70, happiness: 90, energy: 80, cleanliness: 100, health: 100 };
    s.daemons.push(baby);
    s.eggs = s.eggs.filter((e) => e.id !== egg.id);
    s.journal.stats.eggsHatched += 1;
    const parents = egg.parentIds.map((id) => s.daemons.find((d) => d.id === id)?.name ?? "a Daemon that has since moved on");
    logEntry(s, "hatch", egg.gift ? `${baby.name} hatched from the egg ${egg.gift} gave you.` : `${baby.name} hatched from ${parents[0]} and ${parents[1]}'s egg.`, now);
    events.push({ type: "hatched", name: baby.name, daemonId: baby.id, speciesId: baby.speciesId });
  }
  return events;
}

