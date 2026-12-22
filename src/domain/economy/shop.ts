import { FOODS, FOOD_IDS, type FoodId } from "../care/food";
import type { CareState } from "../care/state";

export const PRICES: Record<FoodId, number> = {
  sweet_berry: 5,
  leaf_salad: 8,
  spicy_berry: 8,
  roasted_chestnut: 9,
  sea_kelp: 8,
  shell_cracker: 9,
  spark_seed: 8,
  honey_drop: 9,
  cloud_biscuit: 8,
};

export interface PurchaseResult {
  ok: boolean;
  message: string;
}

export function buyFood(s: CareState, food: FoodId, qty = 1): PurchaseResult {
  const cost = PRICES[food] * qty;
  if (qty < 1 || !Number.isInteger(qty)) return { ok: false, message: "Invalid amount." };
  if (s.coins < cost) return { ok: false, message: `Not enough coins for ${qty} ${FOODS[food].name}.` };
  s.coins -= cost;
  s.inventory[food] += qty;
  return { ok: true, message: `Bought ${qty} ${FOODS[food].name} for ${cost} coins.` };
}

/** The economy is forgiving: a player with no food and no money always gets a way back. */
export function rescueIfBroke(s: CareState): boolean {
  const cheapest = Math.min(...FOOD_IDS.map((f) => PRICES[f]));
  const food = FOOD_IDS.reduce((sum, f) => sum + s.inventory[f], 0);
  if (food > 0 || s.coins >= cheapest) return false;
  s.coins += 15;
  return true;
}
