/** The only channel between Phaser and React. Phaser emits; React subscribes (and may emit commands later). */
export interface GameEvents {
  /** a daemon was selected (null = deselected) */
  select: { id: string; activity: string } | null;
  /** activity of the selected daemon changed */
  activity: { id: string; activity: string };
  toast: string;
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
