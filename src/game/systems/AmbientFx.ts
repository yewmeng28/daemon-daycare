import Phaser from "phaser";
import { daylightAt } from "../../domain/world/daylight";

interface Mote {
  obj: Phaser.GameObjects.Rectangle;
  x: number;
  y: number;
  phase: number;
  speed: number;
}

/** Day/night lighting plus small environmental life: drifting leaves by day, fireflies by night. */
export class AmbientFx {
  private readonly overlay: Phaser.GameObjects.Rectangle;
  private readonly leaves: Mote[] = [];
  private readonly flies: Mote[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly w: number,
    private readonly h: number,
    /** returns the hour of day (0-24); injected so tests / ?hour=22 can override the clock */
    private readonly hour: () => number,
  ) {
    this.overlay = scene.add.rectangle(0, 0, w, h, 0xffffff).setOrigin(0, 0).setDepth(9000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    for (let i = 0; i < 8; i++) this.leaves.push(this.mote(0x6fbf4a, 3, 2, 8900));
    for (let i = 0; i < 14; i++) this.flies.push(this.mote(0xfff59a, 2, 2, 9500));
    this.apply();
  }

  private mote(color: number, w: number, h: number, depth: number): Mote {
    const x = Math.random() * this.w;
    const y = 90 + Math.random() * (this.h - 120);
    return {
      obj: this.scene.add.rectangle(x, y, w, h, color).setDepth(depth),
      x,
      y,
      phase: Math.random() * 10,
      speed: 0.5 + Math.random(),
    };
  }

  private apply(): number {
    const { tint, darkness } = daylightAt(this.hour());
    this.overlay.setFillStyle(tint);
    return darkness;
  }

  private lastApply = -Infinity;

  update(timeMs: number, dtMs: number): void {
    // the light only changes slowly; once a second is plenty
    let darkness = 0;
    if (timeMs - this.lastApply > 1000) {
      this.lastApply = timeMs;
      darkness = this.apply();
      this.leaves.forEach((m) => m.obj.setVisible(darkness < 0.5));
      this.flies.forEach((m) => m.obj.setVisible(darkness >= 0.5));
    }
    const t = timeMs / 1000;
    const dt = dtMs / 1000;
    for (const m of this.leaves) {
      if (!m.obj.visible) continue;
      m.x += 9 * m.speed * dt;
      m.y += 4 * m.speed * dt;
      if (m.x > this.w + 4 || m.y > this.h) {
        m.x = -4;
        m.y = 40 + Math.random() * (this.h * 0.6);
      }
      m.obj.setPosition(Math.round(m.x), Math.round(m.y + Math.sin(t * 1.5 + m.phase) * 6));
      m.obj.setRotation(t * m.speed + m.phase);
    }
    for (const m of this.flies) {
      if (!m.obj.visible) continue;
      m.obj.setPosition(Math.round(m.x + Math.sin(t * 0.6 * m.speed + m.phase) * 18), Math.round(m.y + Math.cos(t * 0.8 * m.speed + m.phase) * 10));
      m.obj.setAlpha(0.35 + 0.65 * Math.max(0, Math.sin(t * 2 * m.speed + m.phase * 3)));
    }
  }
}
