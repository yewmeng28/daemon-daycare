import Phaser from "phaser";
import { SPECIES } from "../../domain/creatures/species";
import type { Daemon } from "../../domain/creatures/daemon";
import type { Rng } from "../../domain/creatures/wander";
import { Wanderer, type Activity } from "../../domain/creatures/wanderer";
import type { CollisionGrid } from "../../domain/world/collision";
import { depthFor } from "../../utils/depth";

const MARGIN = 12; // transparent padding around every sprite frame (see tools/art/engine.py)

/** A daemon in the world: sprite + shadow + selection ring, with autonomous wandering over the collision grid. */
export class DaemonEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly ring: Phaser.GameObjects.Ellipse;
  private readonly brain: Wanderer;
  selected = false;

  constructor(
    scene: Phaser.Scene,
    readonly daemon: Daemon,
    x: number,
    y: number,
    grid: CollisionGrid,
    rng: Rng,
    private readonly onActivity: (e: DaemonEntity) => void,
    onSelect: (e: DaemonEntity) => void,
  ) {
    const id = daemon.speciesId;
    this.brain = new Wanderer([x, y], grid, rng);
    this.shadow = scene.add.ellipse(x, y, 28, 8, 0x1e143c, 0.28);
    this.ring = scene.add.ellipse(x, y, 40, 12).setStrokeStyle(2, 0xfff4a8).setVisible(false);
    this.sprite = scene.add.sprite(x, y + 2, `${id}_idle`).setOrigin(0.5, 1);
    this.sprite.play(`${id}_idle`);
    // tap target = the visible body, not the transparent margin
    const fw = this.sprite.width;
    const fh = this.sprite.height;
    this.sprite.setInteractive(new Phaser.Geom.Rectangle(MARGIN, MARGIN, fw - 2 * MARGIN, fh - MARGIN), Phaser.Geom.Rectangle.Contains);
    this.sprite.on("pointerdown", () => onSelect(this));
    this.sync();
  }

  get x(): number {
    return this.brain.x;
  }
  get y(): number {
    return this.brain.y;
  }
  get activity(): Activity {
    return this.brain.activity;
  }

  setSelected(v: boolean): void {
    this.selected = v;
    this.ring.setVisible(v);
  }

  update(dtMs: number): void {
    if (this.brain.update(dtMs)) {
      this.sprite.play(`${this.daemon.speciesId}_${this.brain.activity === "Wandering" ? "walk" : "idle"}`, true);
      this.onActivity(this);
    }
    this.sync();
  }

  /** keep sprite, shadow and ring glued to the feet and depth-sorted by the feet's y */
  private sync(): void {
    const { x, y } = this;
    // art that faces left is mirrored when walking right; front-view art never flips
    this.sprite.setPosition(x, y + 2).setFlipX(SPECIES[this.daemon.speciesId].flip && this.brain.facingRight);
    this.shadow.setPosition(x, y).setDepth(depthFor(y) - 0.5);
    this.ring.setPosition(x, y + 1).setDepth(depthFor(y) - 0.4);
    this.sprite.setDepth(depthFor(y));
  }
}
