import type { Needs } from "../domain/creatures/daemon";
import type { FoodId, Inventory } from "../domain/care/food";
import type { Offer } from "../domain/bookings/bookings";
import type { JournalEntry } from "../domain/journal/journal";
import type { SpeciesId } from "../domain/creatures/species";

/** What React needs to draw a daemon: a plain copy, never a live game object. */
export interface DaemonView {
  id: string;
  needs: Needs;
  affection: number;
  activity: string;
}

export interface BookingView {
  id: string;
  daemonId: string;
  name: string;
  speciesId: SpeciesId;
  trainer: string;
  endAt: number;
  reward: number;
}

export interface StateSnapshot {
  daemons: DaemonView[];
  inventory: Inventory;
  coins: number;
  reputation: number;
  offers: Offer[];
  bookings: BookingView[];
  eggs: { id: string; parents: [string, string]; gift?: string; createdAt: number; hatchAt: number; nextWarmAt: number }[];
  /** every pair of residents with what breeding them would take (shown in the nursery) */
  pairs: { a: string; b: string; aName: string; bName: string; ok: boolean; reason: string; chance: number; bondPct: number }[];
  /** daemons currently in the daycare (the roster can change when guests come and go) */
  roster: { id: string; name: string; speciesId: SpeciesId; ownership: "resident" | "guest"; owner?: string; ageDays: number; personality: string[]; adult: boolean;
    parentNames?: string[];
    formName: string;
    stage: 1 | 2 | 3;
    bondLevel: number;
    petsToNext: number | null;
    friends: { name: string; level: 1 | 2 }[];
  }[];
  journal: {
    /** form art keys the player has met */
    discovered: string[];
    entries: JournalEntry[];
    stats: { eggsHatched: number; evolutions: number; petsGiven: number; eventsSeen: number };
  };
}

export type Command =
  | { type: "feed"; id: string; food: FoodId }
  | { type: "pet"; id: string }
  | { type: "groom"; id: string }
  | { type: "sleep"; id: string }
  | { type: "wake"; id: string }
  | { type: "play"; id: string }
  | { type: "acceptOffer"; offerId: string }
  | { type: "declineOffer"; offerId: string }
  | { type: "buyFood"; food: FoodId }
  | { type: "breed"; a: string; b: string }
  | { type: "warmEgg"; eggId: string };

/** The only channel between Phaser and React. Phaser emits state; React emits commands. */
export interface GameEvents {
  /** the selected daemon's id (null = deselected) */
  select: string | null;
  /** periodic + after-action snapshot of the care state */
  state: StateSnapshot;
  command: Command;
  toast: string;
  /** something worth saving happened (care action, catch-up) */
  changed: undefined;
}

type Handler<T> = (payload: T) => void;

export class EventBus {
  private handlers = new Map<keyof GameEvents, Set<Handler<never>>>();

  on<K extends keyof GameEvents>(ev: K, fn: Handler<GameEvents[K]>): () => void {
    const set = this.handlers.get(ev) ?? new Set();
    set.add(fn as Handler<never>);
    this.handlers.set(ev, set);
    return () => void set.delete(fn as Handler<never>);
  }

  emit<K extends keyof GameEvents>(ev: K, payload: GameEvents[K]): void {
    this.handlers.get(ev)?.forEach((h) => (h as Handler<GameEvents[K]>)(payload));
  }
}
