import type { Needs } from "../creatures/daemon";
import { SPECIES, type SpeciesId } from "../creatures/species";

/** Provisional balance values (GDD 9.3), all per hour. Keep them here so they are easy to tune. */
export const BALANCE = {
  hungerPerHour: 8,
  happinessPerHour: 2,
  energyPerHour: 7,
  cleanlinessPerHour: 3,
  sleepEnergyPerHour: 12,
  /** hunger and cleanliness fall slower while asleep */
  sleepDecayFactor: 0.5,
  /** below this a need counts as neglected */
  neglectThreshold: 20,
  /** extra happiness lost per hour for each neglected need */
  neglectHappinessPerHour: 3,
  healthLossPerHour: 3,
  healthRegenPerHour: 2,
  /** a daemon below this energy goes looking for a bed; above wakeEnergy it wakes up */
  sleepyEnergy: 25,
  wakeEnergy: 95,
  /** time spent away (or with the tab hidden) counts at this fraction, so breaks are not punished */
  offlineFactor: 0.6,
};

export const clamp = (v: number, lo = 0, hi = 100): number => Math.min(hi, Math.max(lo, v));

export function clampNeeds(n: Needs): Needs {
  return {
    hunger: clamp(n.hunger),
    happiness: clamp(n.happiness),
    energy: clamp(n.energy),
    cleanliness: clamp(n.cleanliness),
    health: clamp(n.health),
  };
}

/** How many needs are being neglected right now (a sleeping daemon is not tired). */
export function neglectCount(n: Needs, sleeping: boolean, b = BALANCE): number {
  let c = 0;
  if (n.hunger < b.neglectThreshold) c++;
  if (n.cleanliness < b.neglectThreshold) c++;
  if (!sleeping && n.energy < b.neglectThreshold) c++;
  return c;
}

/**
 * Pure need decay for `seconds` of elapsed time. Deterministic and independent of rendering, so the
 * same function can drive real-time play and (Milestone 5) offline progression.
 */
export function tickNeeds(n: Needs, speciesId: SpeciesId, seconds: number, sleeping: boolean, b = BALANCE): Needs {
  const h = seconds / 3600;
  const r = SPECIES[speciesId].decay;
  const slow = sleeping ? b.sleepDecayFactor : 1;
  const next: Needs = { ...n };
  next.hunger -= b.hungerPerHour * r.hunger * slow * h;
  next.cleanliness -= b.cleanlinessPerHour * r.cleanliness * slow * h;
  next.energy += sleeping ? b.sleepEnergyPerHour * h : -b.energyPerHour * r.energy * h;
  next.happiness -= (b.happinessPerHour * r.happiness + b.neglectHappinessPerHour * neglectCount(n, sleeping, b)) * h;
  // health only suffers under prolonged neglect, and recovers when basic needs are met
  const starving = n.hunger < b.neglectThreshold * 0.75 || n.cleanliness < b.neglectThreshold * 0.5;
  if (starving) next.health -= b.healthLossPerHour * h;
  else if (n.hunger > 40 && n.cleanliness > 30) next.health += b.healthRegenPerHour * h;
  return clampNeeds(next);
}

export const wantsSleep = (n: Needs, b = BALANCE): boolean => n.energy < b.sleepyEnergy;
export const isRested = (n: Needs, b = BALANCE): boolean => n.energy >= b.wakeEnergy;
