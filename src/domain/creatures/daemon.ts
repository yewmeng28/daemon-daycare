import { SPECIES, type SpeciesId } from "./species";

export interface Needs {
  hunger: number;
  happiness: number;
  energy: number;
  cleanliness: number;
  health: number;
}

export type Ownership = { kind: "resident" } | { kind: "guest"; owner: string };

export interface Daemon {
  id: string;
  name: string;
  speciesId: SpeciesId;
  ownership: Ownership;
  ageDays: number;
  personality: string[];
  /** 0-100 */
  needs: Needs;
  affection: number;
  status: "active" | "sleeping";
}

export const NEED_LABELS: Record<keyof Needs, string> = {
  hunger: "Hunger",
  happiness: "Happiness",
  energy: "Energy",
  cleanliness: "Cleanliness",
  health: "Health",
};

export function createDaemon(id: string, name: string, speciesId: SpeciesId, ownership: Ownership, ageDays = 1): Daemon {
  return {
    id,
    name,
    speciesId,
    ownership,
    ageDays,
    personality: [...SPECIES[speciesId].personality],
    needs: { hunger: 80, happiness: 70, energy: 90, cleanliness: 85, health: 100 },
    affection: 0,
    status: "active",
  };
}

/** The three starters the daycare opens with (needs decay and are restored through the care loop). */
export function createStarterRoster(): Daemon[] {
  return [
    createDaemon("d1", "Pak", "borkchoy", { kind: "resident" }, 12),
    createDaemon("d2", "Ember", "salamber", { kind: "guest", owner: "Trainer Mira" }, 9),
    createDaemon("d3", "Clicky", "krambit", { kind: "resident" }, 15),
  ];
}
