import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { PreloadScene } from "./scenes/PreloadScene";
import { DaycareScene } from "./scenes/DaycareScene";
import { EventBus } from "./events";
import type { CareState } from "../domain/care/state";
import { CORRUPT_KEY, MAIN_KEY, type SaveStore } from "../persistence/indexedDb/store";
import { AutoSaver } from "../persistence/boot";
import { parseSave, serializeSave } from "../persistence/save";

export const WORLD_W = 768;
export const WORLD_H = 448;

/** Owns the Phaser game and its save file. React only mounts/unmounts it; no game logic lives in React. */
export class GameManager {
  private game?: Phaser.Game;
  private saver?: AutoSaver;
  private offs: (() => void)[] = [];
  readonly bus = new EventBus();

  constructor(
    readonly care: CareState,
    private readonly store: SaveStore,
  ) {}

  mount(parent: HTMLElement): void {
    if (this.game) return;
    this.startSaving();
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: WORLD_W,
      height: WORLD_H,
      pixelArt: true,
      roundPixels: true,
      backgroundColor: "#8fd36a",
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [BootScene, PreloadScene, DaycareScene],
      callbacks: { preBoot: (g) => (g.registry.set("bus", this.bus), g.registry.set("care", this.care)) },
    });
  }

  destroy(): void {
    void this.saver?.flush();
    this.stopSaving();
    this.game?.destroy(true);
    this.game = undefined;
  }

  private startSaving(): void {
    const saver = new AutoSaver(this.store, () => this.care);
    this.saver = saver;
    const flushIfHidden = () => document.visibilityState === "hidden" && void saver.flush();
    const flush = () => void saver.flush();
    document.addEventListener("visibilitychange", flushIfHidden);
    window.addEventListener("pagehide", flush);
    const offChanged = this.bus.on("changed", () => saver.request());
    this.offs = [
      () => document.removeEventListener("visibilitychange", flushIfHidden),
      () => window.removeEventListener("pagehide", flush),
      offChanged,
      () => saver.dispose(),
    ];
  }

  private stopSaving(): void {
    this.offs.forEach((off) => off());
    this.offs = [];
    this.saver = undefined;
  }

  /** JSON backup of the current game */
  exportSave(): string {
    return serializeSave(this.care);
  }

  /** Validate and store an imported backup. Throws SaveError if it is not a usable save. The caller reloads afterwards. */
  async importSave(json: string): Promise<void> {
    const state = parseSave(json); // throws before anything is touched
    this.stopSaving(); // otherwise the running game would overwrite the import on its way out
    await this.store.put(MAIN_KEY, serializeSave(state));
  }

  /** Delete the save; the caller reloads afterwards. */
  async reset(): Promise<void> {
    this.stopSaving();
    await this.store.remove(MAIN_KEY);
    await this.store.remove(CORRUPT_KEY);
  }
}
