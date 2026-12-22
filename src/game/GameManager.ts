import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { PreloadScene } from "./scenes/PreloadScene";
import { DaycareScene } from "./scenes/DaycareScene";
import { EventBus } from "./events";
import { createCareState } from "../domain/care/state";

export const WORLD_W = 768;
export const WORLD_H = 448;

/** Owns the Phaser game. React only mounts/unmounts it; no game logic lives in React. */
export class GameManager {
  private game?: Phaser.Game;
  readonly bus = new EventBus();

  mount(parent: HTMLElement): void {
    if (this.game) return;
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
      callbacks: { preBoot: (g) => (g.registry.set("bus", this.bus), g.registry.set("care", createCareState())) },
    });
  }

  destroy(): void {
    this.game?.destroy(true);
    this.game = undefined;
  }
}
