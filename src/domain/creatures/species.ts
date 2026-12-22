import type { FoodId } from "../care/food";

export type SpeciesId = "borkchoy" | "salamber" | "krambit" | "fuzzap" | "dotlet" | "chirpuff";
export type Element = "grass" | "fire" | "water" | "electric" | "bug" | "flying";

/** One body of an evolution line. Art key = assets/anim/<art>_<anim>.png */
export interface FormDef {
  name: string;
  art: string;
  /** the sprite faces left in the source art, so it is mirrored when walking right */
  flip: boolean;
  /** frame size of its sprite sheets */
  size: [number, number];
}

export interface SpeciesDef {
  id: SpeciesId;
  name: string;
  element: Element;
  /** the three stages of the line (GDD 2.5) */
  forms: [FormDef, FormDef, FormDef];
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
  borkchoy: { id: "borkchoy", name: "Borkchoy", element: "grass", forms: [
      { name: "Borkchoy", art: "borkchoy", flip: false, size: [72, 60] },
      { name: "Barkale", art: "barkale", flip: true, size: [92, 68] },
      { name: "Howlettuce", art: "howlettuce", flip: true, size: [100, 84] },
    ],
    personality: ["Loyal", "Affectionate", "Curious", "Slightly mischievous"], blurb: "A leafy little dog that sniffs flowers and digs in the grass.",
    breedingGroups: ["land"], favouriteFoods: ["sweet_berry", "leaf_salad"], dislikedFoods: ["spicy_berry"], decay: { hunger: 1.1, happiness: 1, energy: 1, cleanliness: 1.2 } },
  salamber: { id: "salamber", name: "Salamber", element: "fire", forms: [
      { name: "Salamber", art: "salamber", flip: true, size: [72, 60] },
      { name: "Magmander", art: "magmander", flip: true, size: [96, 62] },
      { name: "Calderander", art: "calderander", flip: true, size: [104, 84] },
    ],
    personality: ["Energetic", "Mischievous", "Adventurous", "Playful"], blurb: "A spark-tailed salamander that loves warm spots.",
    breedingGroups: ["land"], favouriteFoods: ["spicy_berry", "roasted_chestnut"], dislikedFoods: ["sea_kelp"], decay: { hunger: 1, happiness: 1, energy: 1.2, cleanliness: 0.8 } },
  krambit: { id: "krambit", name: "Krambit", element: "water", forms: [
      { name: "Krambit", art: "krambit", flip: false, size: [72, 60] },
      { name: "Krambrine", art: "krambrine", flip: true, size: [88, 70] },
      { name: "Krambarnacle", art: "krambarnacle", flip: true, size: [104, 84] },
    ],
    personality: ["Confident", "Mischievous", "Playful", "Secretly affectionate", "Slightly territorial"], blurb: "A round crab that clicks its claws when pleased.",
    breedingGroups: ["shore"], favouriteFoods: ["sea_kelp", "shell_cracker"], dislikedFoods: ["roasted_chestnut"], decay: { hunger: 0.9, happiness: 1.1, energy: 0.9, cleanliness: 1 } },
  fuzzap: { id: "fuzzap", name: "Fuzzap", element: "electric", forms: [
      { name: "Fuzzap", art: "fuzzap", flip: false, size: [72, 60] },
      { name: "Voltram", art: "voltram", flip: true, size: [92, 64] },
      { name: "Tempestram", art: "tempestram", flip: true, size: [104, 84] },
    ],
    personality: ["Energetic", "Playful", "Mischievous", "Curious"], blurb: "A lamb whose wool is always a little bit static. Do not pet it on a dry day.",
    breedingGroups: ["spark", "storm"], favouriteFoods: ["spark_seed", "roasted_chestnut"], dislikedFoods: ["sea_kelp"], decay: { hunger: 1, happiness: 1, energy: 1.3, cleanliness: 0.9 } },
  dotlet: { id: "dotlet", name: "Dotlet", element: "bug", forms: [
      { name: "Dotlet", art: "dotlet", flip: false, size: [72, 60] },
      { name: "Stagarab", art: "stagarab", flip: true, size: [92, 64] },
      { name: "Titanthorn", art: "titanthorn", flip: true, size: [104, 84] },
    ],
    personality: ["Independent", "Curious", "Lazy", "Affectionate"], blurb: "A round little beetle that counts its own spots and naps in the sun.",
    breedingGroups: ["crawl", "land"], favouriteFoods: ["honey_drop", "leaf_salad"], dislikedFoods: ["spicy_berry"], decay: { hunger: 0.8, happiness: 1, energy: 0.8, cleanliness: 1.1 } },
  chirpuff: { id: "chirpuff", name: "Chirpuff", element: "flying", forms: [
      { name: "Chirpuff", art: "chirpuff", flip: false, size: [72, 60] },
      { name: "Gustrel", art: "gustrel", flip: true, size: [92, 64] },
      { name: "Zephyrion", art: "zephyrion", flip: true, size: [104, 84] },
    ],
    personality: ["Playful", "Shy", "Affectionate", "Adventurous"], blurb: "A fluffy chick that is certain it can fly. It mostly can.",
    breedingGroups: ["sky", "storm"], favouriteFoods: ["cloud_biscuit", "sweet_berry"], dislikedFoods: ["shell_cracker"], decay: { hunger: 1.2, happiness: 1, energy: 1.1, cleanliness: 0.9 } },
};

export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

export const ALL_FORMS: { speciesId: SpeciesId; stage: 1 | 2 | 3; form: FormDef }[] = SPECIES_IDS.flatMap((id) =>
  SPECIES[id].forms.map((form, i) => ({ speciesId: id, stage: (i + 1) as 1 | 2 | 3, form })),
);
