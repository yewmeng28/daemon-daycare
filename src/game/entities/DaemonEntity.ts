import Phaser from "phaser";
import { formOf, stageOf, type Stage } from "../../domain/creatures/evolution";
import { behaviourOf } from "../../domain/creatures/personality";
import type { Daemon } from "../../domain/creatures/daemon";
import type { Rng } from "../../domain/creatures/wander";
import { Wanderer } from "../../domain/creatures/wanderer";
import { isAdult } from "../../domain/breeding/breeding";
import { isRested, tickNeeds, wantsSleep } from "../../domain/care/needs";
import type { CollisionGrid } from "../../domain/world/collision";
import type { Point } from "../../domain/world/pathfinding";
import { depthFor } from "../../utils/depth";

const MARGIN = 12; // transparent padding around every sprite frame (see tools/art/engine.py)

type Mode = "free" | "toSpot" | "busy" | "sleeping";
type Anim = "idle" | "walk" | "sleep" | "happy";

/** A daemon in the world: sprite + shadow + selection ring, wandering, needs ticking and care reactions. */
export class DaemonEntity {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly ring: Phaser.GameObjects.Ellipse;
  private readonly bubble: Phaser.GameObjects.Text;
  private readonly brain: Wanderer;
  private mode: Mode = "free";
  private label = "";
  private after?: () => void;
  private busyLeft = 0;
  private busyAnim: Anim = "idle";
  private bob = false;
  private anim = "";
  private stage: Stage;
  private flash = 0;
  /** visual offsets driven by tweens (hops, rolls) */
  fxY = 0;
  fxAngle = 0;
  selected = false;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly daemon: Daemon,
    x: number,
    y: number,
    grid: CollisionGrid,
    rng: Rng,
    private readonly bed: Point,
    private readonly timeScale: number,
    onSelect: (e: DaemonEntity) => void,
    findCompany: (e: DaemonEntity) => Point | null,
    private readonly onEvolve: (e: DaemonEntity, from: Stage, to: Stage) => void,
  ) {
    this.stage = stageOf(daemon);
    this.brain = new Wanderer([x, y], grid, rng, behaviourOf(daemon.personality), () => findCompany(this));
    this.shadow = scene.add.ellipse(x, y, 28, 8, 0x1e143c, 0.28);
    this.ring = scene.add.ellipse(x, y, 40, 12).setStrokeStyle(2, 0xfff4a8).setVisible(false);
    this.sprite = scene.add.sprite(x, y + 2, `${formOf(daemon).art}_idle`).setOrigin(0.5, 1);
    this.bubble = scene.add.text(x, y, "", { fontSize: "12px", fontFamily: "monospace" }).setOrigin(0.5, 1);
    this.setHitArea();
    this.sprite.on("pointerdown", () => onSelect(this));
    if (daemon.status === "sleeping") this.curlUp();
    this.refreshAnim();
    this.sync();
  }

  /** tap target = the visible body, not the transparent margin */
  private setHitArea(): void {
    const fw = this.sprite.width;
    const fh = this.sprite.height;
    this.sprite.setInteractive(new Phaser.Geom.Rectangle(MARGIN, MARGIN, fw - 2 * MARGIN, fh - MARGIN), Phaser.Geom.Rectangle.Contains);
  }

  get x(): number {
    return this.brain.x;
  }
  get y(): number {
    return this.brain.y;
  }
  get isSleeping(): boolean {
    return this.mode === "sleeping";
  }
  /** true while the daemon is free to be given a new task */
  get isFree(): boolean {
    return this.mode === "free";
  }
  get activity(): string {
    if (this.mode === "sleeping") return "Sleeping";
    if (this.mode === "busy" || this.mode === "toSpot") return this.label;
    return this.brain.activity;
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.ring.destroy();
    this.bubble.destroy();
  }

  setSelected(v: boolean): void {
    this.selected = v;
    this.ring.setVisible(v);
  }

  update(dtMs: number): void {
    const d = this.daemon;
    d.needs = tickNeeds(d.needs, d.speciesId, (dtMs / 1000) * this.timeScale, this.isSleeping);
    d.ageDays += dtMs / 86_400_000;

    if (this.mode === "free" && wantsSleep(d.needs)) this.sleep();
    else if (this.mode === "sleeping" && isRested(d.needs)) this.wake();
    d.status = this.mode === "sleeping" ? "sleeping" : "active";
    if (stageOf(d) !== this.stage) this.evolve();
    this.flash = Math.max(0, this.flash - dtMs);

    this.brain.update(dtMs);
    if (this.mode === "toSpot" && !this.brain.hasPath) {
      const done = this.after;
      this.after = undefined;
      this.mode = "free";
      this.brain.held = true;
      done?.();
      if (this.mode === "free") this.setMode("free"); // the task did not start anything else
    }
    if (this.mode === "busy") {
      this.busyLeft -= dtMs;
      if (this.busyLeft <= 0) {
        const done = this.after;
        this.after = undefined;
        this.setMode("free");
        done?.();
      }
    }
    this.refreshAnim();
    this.sync();
  }

  private setMode(m: Mode): void {
    this.mode = m;
    this.brain.held = m !== "free";
  }

  /** walk to a spot, then run `after` (the callback may start a new task) */
  walkThen(spot: Point, label: string, after: () => void): boolean {
    if (!this.brain.goTo(spot)) return false;
    this.label = label;
    this.after = after;
    this.setMode("toSpot");
    return true;
  }

  /** stand still playing an animation for a while */
  doFor(label: string, ms: number, anim: Anim, opts: { bob?: boolean; then?: () => void } = {}): void {
    this.label = label;
    this.busyLeft = ms;
    this.busyAnim = anim;
    this.bob = opts.bob ?? false;
    this.after = opts.then;
    this.brain.stop();
    this.setMode("busy");
    if (this.bob) {
      this.scene.tweens.add({ targets: this, fxY: -3, duration: 160, yoyo: true, repeat: Math.floor(ms / 320), onComplete: () => (this.fxY = 0) });
    }
  }

  /** lie down on the bed right away (used when the saved or simulated state says it is asleep) */
  private curlUp(): void {
    this.brain.stop();
    this.brain.place(this.bed);
    this.setMode("sleeping");
    this.label = "Sleeping";
  }

  /** after the simulation changed `daemon.status` behind our back (offline catch-up) */
  syncStatus(): void {
    if (this.daemon.status === "sleeping" && this.mode !== "sleeping") this.curlUp();
    else if (this.daemon.status === "active" && this.mode === "sleeping") this.wake();
  }

  /** go to bed (or curl up where it stands if the bed is unreachable) */
  sleep(): void {
    const lie = () => {
      this.brain.stop();
      this.setMode("sleeping");
      this.label = "Sleeping";
    };
    if (!this.walkThen(this.bed, "Heading to bed", lie)) lie();
  }

  wake(): void {
    if (this.mode !== "sleeping") return;
    this.setMode("free");
    this.brain.stop();
  }

  float(text: string, color = "#fff4a8"): void {
    const t = this.scene.add
      .text(this.x, this.y - this.sprite.height + 14, text, { fontSize: "12px", fontFamily: "monospace", color, stroke: "#2a1d2e", strokeThickness: 3 })
      .setOrigin(0.5)
      .setDepth(10000);
    this.scene.tweens.add({ targets: t, y: t.y - 22, alpha: 0, duration: 1100, onComplete: () => t.destroy() });
  }

  /** species-specific petting reaction (GDD 11.2) */
  petFx(): void {
    const id = this.daemon.speciesId;
    this.doFor("Happy", 1800, "happy");
    this.float("♥", "#ff8fb1");
    if (id === "borkchoy") {
      this.scene.tweens.add({ targets: this, fxAngle: 360, fxY: -8, duration: 650, yoyo: false, onComplete: () => ((this.fxAngle = 0), (this.fxY = 0)) });
    } else if (id === "salamber") {
      for (let i = 0; i < 7; i++) this.spark();
    } else {
      this.float("click click!", "#bfeaff");
    }
  }

  /** the daemon has grown into its next form: new art, a flash and a shower of sparks */
  private evolve(): void {
    const from = this.stage;
    this.stage = stageOf(this.daemon);
    this.anim = "";
    this.refreshAnim(); // switches to the new form's sprite sheet
    this.setHitArea();
    this.flash = 700;
    for (let i = 0; i < 16; i++) this.spark();
    this.float("✨ Evolved!", "#fff4a8");
    this.scene.tweens.add({ targets: this, fxY: -10, duration: 260, yoyo: true, onComplete: () => (this.fxY = 0) });
    this.onEvolve(this, from, this.stage);
  }

  playFx(): void {
    this.doFor("Playing", 1800, "happy", { bob: true });
    this.float("♪", "#bfeaff");
  }

  private spark(): void {
    const s = this.scene.add.rectangle(this.x + (Math.random() - 0.5) * 20, this.y - 16, 3, 3, 0xffc13a).setDepth(10000);
    this.scene.tweens.add({
      targets: s,
      x: s.x + (Math.random() - 0.5) * 40,
      y: s.y - 14 - Math.random() * 22,
      alpha: 0,
      duration: 600 + Math.random() * 400,
      onComplete: () => s.destroy(),
    });
  }

  private refreshAnim(): void {
    let a: Anim = "idle";
    if (this.mode === "sleeping") a = "sleep";
    else if (this.mode === "busy") a = this.busyAnim;
    else if (this.mode === "toSpot" || this.brain.activity === "Wandering") a = "walk";
    const key = `${formOf(this.daemon).art}_${a}`;
    if (key !== this.anim) {
      this.anim = key;
      this.sprite.play(key, true);
    }
  }

  private bubbleText(): string {
    const n = this.daemon.needs;
    if (this.isSleeping) return "z";
    if (n.hunger < 20) return "🍖";
    if (n.cleanliness < 20) return "🫧";
    if (n.happiness < 20) return "💧";
    return "";
  }

  /** keep sprite, shadow and ring glued to the feet and depth-sorted by the feet's y */
  private sync(): void {
    const { x, y } = this;
    // art that faces left is mirrored when walking right; front-view art never flips
    this.sprite
      .setPosition(x, y + 2 + this.fxY)
      .setAngle(this.fxAngle)
      .setScale(isAdult(this.daemon) ? 1 : 0.75)
      .setFlipX(formOf(this.daemon).flip && this.brain.facingRight);
    if (this.flash > 0) this.sprite.setTintFill(0xffffff);
    else if (this.daemon.tint !== undefined) this.sprite.setTint(this.daemon.tint);
    else this.sprite.clearTint();
    this.shadow.setScale(this.sprite.width / 72, 1).setPosition(x, y).setDepth(depthFor(y) - 0.5);
    this.ring.setPosition(x, y + 1).setDepth(depthFor(y) - 0.4);
    this.sprite.setDepth(depthFor(y));
    this.bubble.setText(this.bubbleText()).setPosition(x, y - this.sprite.height + 18).setDepth(10000);
  }
}
