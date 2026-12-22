import { createCareState, type CareState } from "../domain/care/state";
import { formatDuration, simulateGame, type SimEvent } from "../domain/simulation/simulate";
import { CORRUPT_KEY, MAIN_KEY, type SaveStore } from "./indexedDb/store";
import { bookingTimeScale } from "../utils/params";
import { SaveError } from "./errors";
import { parseSave, serializeSave } from "./save";

export interface BootResult {
  care: CareState;
  /** shown to the player once the game starts */
  notice?: string;
  events: SimEvent[];
}

/** Load the saved game (running offline progression), or start fresh. A corrupt save is kept aside, never silently lost. */
export async function loadGame(store: SaveStore, now = Date.now()): Promise<BootResult> {
  let raw: string | null = null;
  try {
    raw = await store.get(MAIN_KEY);
  } catch {
    return { care: createCareState(now), events: [], notice: "Saving is unavailable in this browser; progress won't persist." };
  }
  if (raw === null) return { care: createCareState(now), events: [] };
  try {
    const saved = parseSave(raw);
    const sim = simulateGame(saved, now, bookingTimeScale());
    let notice = sim.elapsedMs > 60_000 ? `Welcome back! You were away for ${formatDuration(sim.elapsedMs)}.` : undefined;
    const done = sim.bookingEvents.filter((e) => e.type === "completed");
    if (notice && done.length) {
      const coins = done.reduce((sum, e) => sum + (e.type === "completed" ? e.reward : 0), 0);
      notice += ` ${done.length} guest${done.length > 1 ? "s" : ""} went home (+${coins} coins).`;
    }
    return { care: sim.state, events: sim.events, notice };
  } catch (e) {
    if (!(e instanceof SaveError)) throw e;
    await store.put(CORRUPT_KEY, raw).catch(() => undefined);
    return { care: createCareState(now), events: [], notice: `Your save could not be read (${e.message}) so a new game was started. The old data was kept as a backup.` };
  }
}

/** Debounced + periodic writer. `flush()` is for tab hide / unload. */
export class AutoSaver {
  private timer?: ReturnType<typeof setTimeout>;
  private interval?: ReturnType<typeof setInterval>;

  constructor(
    private readonly store: SaveStore,
    private readonly snapshot: () => CareState,
    private readonly debounceMs = 1500,
    periodMs = 15000,
  ) {
    this.interval = setInterval(() => void this.flush(), periodMs);
  }

  /** call after an important change */
  request(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), this.debounceMs);
  }

  async flush(): Promise<void> {
    clearTimeout(this.timer);
    const state = this.snapshot();
    try {
      await this.store.put(MAIN_KEY, serializeSave(state));
    } catch {
      /* storage may be full or blocked; the next attempt will retry */
    }
  }

  dispose(): void {
    clearTimeout(this.timer);
    clearInterval(this.interval);
  }
}
