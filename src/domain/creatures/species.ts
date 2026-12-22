import type { FoodId } from "../care/food";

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
  personality: string[];
  blurb: string;
  /** species sharing a group can interbreed */
  breedingGroups: string[];
  favouriteFoods: FoodId[];
  dislikedFoods: FoodId[];
  /** multipliers on the base decay rates */
  decay: { hunger: number; happiness: number; energy: number; cleanliness: number };
}

/** Data-driven species table: add a Daemon here plus art, not in game logic. */
export const SPECIES: Record<SpeciesId, SpeciesDef> = {
  borkchoy: { id: "borkchoy", name: "Borkchoy", element: "grass", art: "borkchoy", flip: false,
    personality: ["Loyal", "Affectionate", "Curious", "Slightly mischievous"], blurb: "A leafy little dog that sniffs flowers and digs in the grass.",
    breedingGroups: ["land"], favouriteFoods: ["sweet_berry", "leaf_salad"], dislikedFoods: ["spicy_berry"], decay: { hunger: 1.1, happiness: 1, energy: 1, cleanliness: 1.2 } },
  salamber: { id: "salamber", name: "Salamber", element: "fire", art: "salamber", flip: true,
    personality: ["Energetic", "Mischievous", "Adventurous", "Playful"], blurb: "A spark-tailed salamander that loves warm spots.",
    breedingGroups: ["land"], favouriteFoods: ["spicy_berry", "roasted_chestnut"], dislikedFoods: ["sea_kelp"], decay: { hunger: 1, happiness: 1, energy: 1.2, cleanliness: 0.8 } },
  krambit: { id: "krambit", name: "Krambit", element: "water", art: "krambit", flip: false,
    personality: ["Confident", "Mischievous", "Playful", "Secretly affectionate", "Slightly territorial"], blurb: "A round crab that clicks its claws when pleased.",
    breedingGroups: ["shore"], favouriteFoods: ["sea_kelp", "shell_cracker"], dislikedFoods: ["roasted_chestnut"], decay: { hunger: 0.9, happiness: 1.1, energy: 0.9, cleanliness: 1 } },
};

export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
