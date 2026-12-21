export type SpeciesId = "borkchoy" | "salamber" | "krambit";
export type Element = "grass" | "fire" | "water";

export interface SpeciesDef {
  id: SpeciesId;
  name: string;
  element: Element;
  /** Art key of the base form (assets/anim/<art>_<anim>.png) */
  art: string;
  /** Sprite faces left in the source art */
  flip: boolean;
}

/** Data-driven species table: add a Daemon here plus art, not in game logic. */
export const SPECIES: Record<SpeciesId, SpeciesDef> = {
  borkchoy: { id: "borkchoy", name: "Borkchoy", element: "grass", art: "borkchoy", flip: false },
  salamber: { id: "salamber", name: "Salamber", element: "fire", art: "salamber", flip: true },
  krambit: { id: "krambit", name: "Krambit", element: "water", art: "krambit", flip: false },
};

export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
