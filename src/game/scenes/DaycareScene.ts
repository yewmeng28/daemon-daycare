import Phaser from "phaser";
import { createStarterRoster } from "../../domain/creatures/daemon";
import { CollisionGrid, type WorldLayout } from "../../domain/world/collision";
import { depthFor, type Prop } from "../../utils/depth";
import { DaemonEntity } from "../entities/DaemonEntity";
import type { EventBus } from "../events";

type Layout = WorldLayout & { props: number[][]; pond: { cx: number; cy: number; rx: number; ry: number } };

const HOTSPOT_TIPS: Record<string, string> = {
  door: "The daycare door. Guest bookings arrive here (Milestone 7).",
  food: "Feeding station. Feeding arrives in Milestone 4.",
  bench: "A cosy bench. Daemons like to rest nearby.",
  pond: "The pond. Splash!",
  sand: "The sandpit playground.",
  gate: "The sleeping pen.",
};

/** Milestones 2 + 3: navigable environment (tiles, collision, props) and wandering, selectable Daemons. */
export class DaycareScene extends Phaser.Scene {
  private bus!: EventBus;
  private grid!: CollisionGrid;
  private entities: DaemonEntity[] = [];
  private selected: DaemonEntity | null = null;
  private shimmer!: Phaser.GameObjects.Graphics;
  private layout!: Layout;

  constructor() {
    super("Daycare");
  }

  init(): void {
    this.bus = this.registry.get("bus") as EventBus;
    this.entities = [];
    this.selected = null;
  }

  create(): void {
    this.layout = this.cache.json.get("layout") as Layout;
    this.grid = new CollisionGrid(this.layout);
    this.add.image(0, 0, "bg").setOrigin(0, 0).setDepth(-1);
    this.cameras.main.setBounds(0, 0, this.layout.size[0], this.layout.size[1]);

    this.buildProps();
    this.buildHotspots();
    this.shimmer = this.add.graphics().setDepth(0);
    this.spawnDaemons();

    // tapping empty ground deselects
    this.input.on("pointerdown", (_p: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length === 0) this.select(null);
    });
    // test hook: ?select=d1 preselects a daemon (used for screenshots / e2e)
    const pre = new URLSearchParams(window.location.search).get("select");
    if (pre) this.select(this.entities.find((e) => e.daemon.id === pre) ?? null);
    this.events.on("shutdown", () => this.input.removeAllListeners());
  }

  /** tall props are depth-sorted against daemons by their base line (never walk "through" them) */
  private buildProps(): void {
    const atlas = this.textures.get("props");
    this.layout.props.forEach((q, i) => {
      const p: Prop = { x: q[0], y: q[1], w: q[2], h: q[3], baseY: q[4], atlasY: q[5] };
      atlas.add(`prop${i}`, 0, 0, p.atlasY, p.w, p.h);
      this.add.image(p.x, p.y, "props", `prop${i}`).setOrigin(0, 0).setDepth(depthFor(p.baseY));
    });
  }

  /** basic environmental interactions: tap a spot of the daycare to learn what it is */
  private buildHotspots(): void {
    for (const [name, [x, y]] of Object.entries(this.layout.hotspots)) {
      const zone = this.add.zone(x, y, 36, 30).setInteractive({ useHandCursor: true });
      zone.setDepth(-0.5);
      zone.on("pointerdown", () => this.bus.emit("toast", HOTSPOT_TIPS[name] ?? name));
    }
  }

  private spawnDaemons(): void {
    const spots: [number, number][] = [
      [200, 250],
      [560, 270],
      [330, 330],
    ];
    createStarterRoster().forEach((d, i) => {
      const [x, y] = this.grid.nearestFree(...spots[i])!;
      const e = new DaemonEntity(
        this,
        d,
        x,
        y,
        this.grid,
        Math.random,
        (en) => en === this.selected && this.bus.emit("activity", { id: en.daemon.id, activity: en.activity }),
        (en) => this.select(en),
      );
      this.entities.push(e);
    });
  }

  private select(e: DaemonEntity | null): void {
    if (this.selected === e) return;
    this.selected?.setSelected(false);
    this.selected = e;
    e?.setSelected(true);
    this.bus.emit("select", e ? { id: e.daemon.id, activity: e.activity } : null);
  }

  update(_t: number, dt: number): void {
    for (const e of this.entities) e.update(dt);
    this.drawPondShimmer(this.time.now / 1000);
  }

  private drawPondShimmer(t: number): void {
    const { cx, cy, rx, ry } = this.layout.pond;
    this.shimmer.clear().fillStyle(0xd8f4ff, 0.9);
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.5 + i * 0.37) % 1;
      if (ph < 0.5) {
        const a = i * 2.4;
        const r = 0.2 + (i % 4) * 0.18;
        this.shimmer.fillRect(Math.round(cx + Math.cos(a) * rx * r - 1), Math.round(cy + Math.sin(a) * ry * r), 3, 1);
      }
    }
  }
}
