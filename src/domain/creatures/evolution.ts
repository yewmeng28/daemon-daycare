import { SPECIES, type FormDef } from "./species";
import type { Daemon } from "./daemon";

/** Prototype values from the GDD (2.5): bond level rises every 10 pets; stage 2 at 20 pets, stage 3 at 40. */
export const EVOLUTION = { petsPerBondLevel: 10, stage2Pets: 20, stage3Pets: 40 };

export type Stage = 1 | 2 | 3;

export const bondLevel = (pets: number): number => Math.floor(pets / EVOLUTION.petsPerBondLevel) + 1;

export function stageForPets(pets: number): Stage {
  return pets >= EVOLUTION.stage3Pets ? 3 : pets >= EVOLUTION.stage2Pets ? 2 : 1;
}

/** Guest Daemons never evolve. */
export const stageOf = (d: Daemon): Stage => (d.ownership.kind === "guest" ? 1 : stageForPets(d.pets));

export const formOf = (d: Daemon): FormDef => SPECIES[d.speciesId].forms[stageOf(d) - 1];

/** Pets still needed for the next stage, or null at the final stage / for guests. */
export function petsToNextStage(d: Daemon): number | null {
  if (d.ownership.kind === "guest") return null;
  const stage = stageOf(d);
  if (stage === 3) return null;
  return (stage === 1 ? EVOLUTION.stage2Pets : EVOLUTION.stage3Pets) - d.pets;
}
