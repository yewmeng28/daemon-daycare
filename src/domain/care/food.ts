export type FoodId = "sweet_berry" | "leaf_salad" | "spicy_berry" | "roasted_chestnut" | "sea_kelp" | "shell_cracker";

export interface FoodDef {
  id: FoodId;
  name: string;
  /** hunger restored (GDD 9.3: roughly 25-40) */
  nutrition: number;
  emoji: string;
}

export const FOODS: Record<FoodId, FoodDef> = {
  sweet_berry: { id: "sweet_berry", name: "Sweet Berry", nutrition: 30, emoji: "🫐" },
  leaf_salad: { id: "leaf_salad", name: "Leaf Salad", nutrition: 35, emoji: "🥬" },
  spicy_berry: { id: "spicy_berry", name: "Spicy Berry", nutrition: 30, emoji: "🌶️" },
  roasted_chestnut: { id: "roasted_chestnut", name: "Roasted Chestnut", nutrition: 35, emoji: "🌰" },
  sea_kelp: { id: "sea_kelp", name: "Sea Kelp", nutrition: 30, emoji: "🌿" },
  shell_cracker: { id: "shell_cracker", name: "Shell Cracker", nutrition: 35, emoji: "🍘" },
};

export const FOOD_IDS = Object.keys(FOODS) as FoodId[];

export type Inventory = Record<FoodId, number>;

export function createStarterInventory(): Inventory {
  return { sweet_berry: 5, leaf_salad: 3, spicy_berry: 3, roasted_chestnut: 3, sea_kelp: 3, shell_cracker: 3 };
}

/** Removes one item. Returns false (and changes nothing) if none is left. */
export function consumeItem(inv: Inventory, id: FoodId): boolean {
  if (inv[id] <= 0) return false;
  inv[id] -= 1;
  return true;
}
