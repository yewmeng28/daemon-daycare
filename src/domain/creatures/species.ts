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
}

/** Data-driven species table: add a Daemon here plus art, not in game logic. */
export const SPECIES: Record<SpeciesId, SpeciesDef> = {
  borkchoy: { id: "borkchoy", name: "Borkchoy", element: "grass", art: "borkchoy", flip: false,
    personality: ["Loyal", "Affectionate", "Curious", "Slightly mischievous"], blurb: "A leafy little dog that sniffs flowers and digs in the grass." },
  salamber: { id: "salamber", name: "Salamber", element: "fire", art: "salamber", flip: true,
    personality: ["Energetic", "Mischievous", "Adventurous", "Playful"], blurb: "A spark-tailed salamander that loves warm spots." },
  krambit: { id: "krambit", name: "Krambit", element: "water", art: "krambit", flip: false,
    personality: ["Confident", "Mischievous", "Playful", "Secretly affectionate", "Slightly territorial"], blurb: "A round crab that clicks its claws when pleased." },
};

export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];
