import type { Needs } from "../domain/creatures/daemon";
import type { FoodId, Inventory } from "../domain/care/food";

/** What React needs to draw a daemon: a plain copy, never a live game object. */
export interface DaemonView {
  id: string;
  needs: Needs;
  affection: number;
  activity: string;
}

export interface StateSnapshot {
  daemons: DaemonView[];
  inventory: Inventory;
}

export type Command =
  | { type: "feed"; id: string; food: FoodId }
  | { type: "pet"; id: string }
  | { type: "groom"; id: string }
  | { type: "sleep"; id: string }
  | { type: "wake"; id: string };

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
