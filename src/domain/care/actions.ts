import type { Daemon } from "../creatures/daemon";
import { SPECIES } from "../creatures/species";
import { behaviourOf } from "../creatures/personality";
import { FOODS, consumeItem, type FoodId, type Inventory } from "./food";
import { clamp, clampNeeds, neglectCount } from "./needs";

export type Reaction = "favourite" | "neutral" | "disliked";

export interface ActionResult {
  ok: boolean;
  message: string;
  reaction?: Reaction;
}

export function foodReaction(daemon: Pick<Daemon, "speciesId">, food: FoodId): Reaction {
  const sp = SPECIES[daemon.speciesId];
  if (sp.favouriteFoods.includes(food)) return "favourite";
  if (sp.dislikedFoods.includes(food)) return "disliked";
  return "neutral";
}

/** A daemon this full refuses food. */
export const FULL_AT = 95;

export function canFeed(daemon: Daemon, inv: Inventory, food: FoodId): ActionResult {
  if (inv[food] <= 0) return { ok: false, message: `No ${FOODS[food].name} left.` };
  if (daemon.needs.hunger >= FULL_AT) return { ok: false, message: `${daemon.name} is not hungry.` };
  return { ok: true, message: "" };
}

/** Feeding: consumes one item, restores hunger, and favourites / dislikes change happiness and affection. */
export function feed(daemon: Daemon, inv: Inventory, food: FoodId): ActionResult {
  const check = canFeed(daemon, inv, food);
  if (!check.ok) return check;
  consumeItem(inv, food);
  const reaction = foodReaction(daemon, food);
  const n = { ...daemon.needs };
  const nutrition = FOODS[food].nutrition;
  if (reaction === "favourite") {
    n.hunger += nutrition;
    n.happiness += 12;
    daemon.affection = clamp(daemon.affection + 2);
  } else if (reaction === "disliked") {
    n.hunger += nutrition * 0.5;
    n.happiness -= 8;
  } else {
    n.hunger += nutrition;
    n.happiness += 3;
  }
  daemon.needs = clampNeeds(n);
  const message =
    reaction === "favourite"
      ? `${daemon.name} loves the ${FOODS[food].name}!`
      : reaction === "disliked"
        ? `${daemon.name} pulls a face at the ${FOODS[food].name}.`
        : `${daemon.name} munches the ${FOODS[food].name}.`;
  return { ok: true, message, reaction };
}

/** Petting: happiness and affection up. Gains are halved while the daemon is being neglected. */
export function pet(daemon: Daemon): ActionResult {
  const neglected = neglectCount(daemon.needs, false) > 0;
  daemon.needs = clampNeeds({ ...daemon.needs, happiness: daemon.needs.happiness + 6 });
  daemon.affection = clamp(daemon.affection + (neglected ? 1.5 : 3) * behaviourOf(daemon.personality).petMul);
  daemon.pets += 1;
  return { ok: true, message: `${daemon.name} enjoys the pets.` };
}

export function groom(daemon: Daemon): ActionResult {
  if (daemon.needs.cleanliness >= 95) return { ok: false, message: `${daemon.name} is already spotless.` };
  daemon.needs = clampNeeds({
    ...daemon.needs,
    cleanliness: daemon.needs.cleanliness + 45,
    happiness: daemon.needs.happiness + 2,
  });
  daemon.affection = clamp(daemon.affection + 1);
  return { ok: true, message: `${daemon.name} is sparkling clean.` };
}

/** Playing: a happy, affectionate, slightly tiring activity. Playful and energetic daemons enjoy it most. */
export function play(daemon: Daemon): ActionResult {
  if (daemon.needs.energy < 15) return { ok: false, message: `${daemon.name} is too tired to play.` };
  if (daemon.needs.hunger < 15) return { ok: false, message: `${daemon.name} is too hungry to play.` };
  daemon.needs = clampNeeds({
    ...daemon.needs,
    happiness: daemon.needs.happiness + 8 * behaviourOf(daemon.personality).playMul,
    energy: daemon.needs.energy - 8,
    hunger: daemon.needs.hunger - 3,
  });
  daemon.affection = clamp(daemon.affection + 2);
  return { ok: true, message: `${daemon.name} had a wonderful time playing.` };
}
