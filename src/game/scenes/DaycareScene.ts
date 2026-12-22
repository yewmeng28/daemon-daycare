import Phaser from "phaser";
import { feed, canFeed, groom, pet } from "../../domain/care/actions";
import { FOODS } from "../../domain/care/food";
import { createCareState, type CareState } from "../../domain/care/state";
import { isRested } from "../../domain/care/needs";
import { elapsedMs, formatDuration, simulateGame } from "../../domain/simulation/simulate";
import { CollisionGrid, type WorldLayout } from "../../domain/world/collision";
import { depthFor, type Prop } from "../../utils/depth";
import { DaemonEntity } from "../entities/DaemonEntity";
import type { Command, EventBus, StateSnapshot } from "../events";
import { playSfx } from "../../utils/sfx";
import { hourOf } from "../../domain/world/daylight";
import { AmbientFx } from "../systems/AmbientFx";

type Layout = WorldLayout & { props: number[][]; pond: { cx: number; cy: number; rx: number; ry: number } };

const HOTSPOT_TIPS: Record<string, string> = {
  door: "The daycare door. Guest bookings arrive here (Milestone 7).",
  food: "Feeding station. Pick a Daemon, then choose a food to feed it.",
  bench: "A cosy bench. Daemons like to rest nearby.",
  pond: "The pond. Splash!",
  sand: "The sandpit playground.",
  gate: "The sleeping pen.",
};

/** Milestones 2-4: navigable environment, wandering selectable Daemons and the care loop. */
export class DaycareScene extends Phaser.Scene {
  private bus!: EventBus;
  private grid!: CollisionGrid;
  private entities: DaemonEntity[] = [];
  private selected: DaemonEntity | null = null;
  private shimmer!: Phaser.GameObjects.Graphics;
  private layout!: Layout;
  private care!: CareState;
  private timeScale = 1;
  private sinceSnapshot = 0;
  private lastFrameAt = Date.now();
  private ambient!: AmbientFx;

  constructor() {
    super("Daycare");
  }

  init(): void {
    this.bus = this.registry.get("bus") as EventBus;
    this.entities = [];
    this.selected = null;
    this.care = (this.registry.get("care") as CareState | undefined) ?? createCareState();
    // test hook: ?speed=60 makes needs change 60x faster (for playtesting and e2e)
    const speed = Number(new URLSearchParams(window.location.search).get("speed"));
    this.timeScale = speed > 0 ? speed : 1;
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
    // test hook: ?hour=22 forces the time of day (day/night lighting)
    const hourParam = new URLSearchParams(window.location.search).get("hour");
    this.ambient = new AmbientFx(this, this.layout.size[0], this.layout.size[1], () =>
      hourParam !== null && Number.isFinite(Number(hourParam)) ? Number(hourParam) : hourOf(new Date()),
    );

    // tapping empty ground deselects
    this.input.on("pointerdown", (_p: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length === 0) this.select(null);
    });
    // test hook: ?select=d1 preselects a daemon (used for screenshots / e2e)
    const pre = new URLSearchParams(window.location.search).get("select");
    if (pre) this.select(this.entities.find((e) => e.daemon.id === pre) ?? null);
    // test hook: ?debug exposes daemon world positions so browser tests can click on them
    if (new URLSearchParams(window.location.search).has("debug")) {
      (window as unknown as { __daycare: unknown }).__daycare = {
        daemons: () => this.entities.map((e) => ({ id: e.daemon.id, x: e.x, y: e.y, height: e.sprite.height })),
      };
    }
    const off = this.bus.on("command", (c) => this.handle(c));
    this.events.on("shutdown", () => {
      off();
      this.input.removeAllListeners();
    });
    this.emitState();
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
    const [gx, gy] = this.layout.hotspots.gate;
    this.care.daemons.forEach((d, i) => {
      const [x, y] = this.grid.nearestFree(...spots[i])!;
      const bed = this.grid.nearestFree(gx + (i - 1) * 22, gy + 10) ?? [x, y];
      const e = new DaemonEntity(this, d, x, y, this.grid, Math.random, bed, this.timeScale, (en) => this.tapDaemon(en));
      this.entities.push(e);
    });
  }

  /** first tap selects; tapping the selected daemon again pets it */
  private tapDaemon(e: DaemonEntity): void {
    if (this.selected === e) this.handle({ type: "pet", id: e.daemon.id });
    else {
      playSfx("tap");
      this.select(e);
    }
  }

  private handle(c: Command): void {
    const e = this.entities.find((en) => en.daemon.id === c.id);
    if (!e) return;
    const d = e.daemon;
    const refuse = (msg: string) => {
      playSfx("no");
      this.bus.emit("toast", msg);
    };
    if (c.type === "wake") {
      e.wake();
      playSfx("wake");
    } else if (c.type === "sleep") {
      if (e.isSleeping) return refuse(`${d.name} is already asleep.`);
      if (isRested(d.needs)) return refuse(`${d.name} is not tired.`);
      if (!e.isFree) return refuse(`${d.name} is busy.`);
      e.sleep();
      playSfx("sleep");
    } else if (e.isSleeping) {
      return refuse(`${d.name} is asleep. Wake them first.`);
    } else if (c.type === "pet") {
      const r = pet(d);
      e.petFx();
      playSfx("pet");
      this.bus.emit("toast", r.message);
    } else if (c.type === "groom") {
      if (!e.isFree) return refuse(`${d.name} is busy.`);
      const r = groom(d);
      if (!r.ok) return refuse(r.message);
      e.doFor("Grooming", 1600, "happy", { bob: true });
      e.float("🫧");
      playSfx("wash");
      this.bus.emit("toast", r.message);
    } else if (c.type === "feed") {
      if (!e.isFree) return refuse(`${d.name} is busy.`);
      const check = canFeed(d, this.care.inventory, c.food);
      if (!check.ok) return refuse(check.message);
      const spot = this.grid.nearestFree(...this.layout.hotspots.food) ?? [e.x, e.y];
      const eat = () => {
        const r = feed(d, this.care.inventory, c.food);
        if (!r.ok) return refuse(r.message);
        this.markChanged();
        playSfx("eat");
        e.doFor("Eating", 1700, r.reaction === "disliked" ? "idle" : "happy", {
          bob: true,
          then: () => {
            if (r.reaction === "favourite") {
              e.float("♥ Yum!", "#ff8fb1");
              playSfx("yum");
            } else if (r.reaction === "disliked") {
              e.float("Yuck!", "#9be37a");
              playSfx("yuck");
            }
            this.bus.emit("toast", r.message);
            this.emitState();
          },
        });
        e.float(FOODS[c.food].emoji);
      };
      if (!e.walkThen(spot, "Heading to food", eat)) eat();
    }
    this.emitState();
    this.markChanged();
  }

  /**
   * Phaser stops its clock while the tab is hidden. Use wall-clock timestamps (not frame deltas) as the
   * source of truth and run the offline simulation over whatever time the game missed.
   */
  private catchUpAfterGap(dt: number): void {
    const now = Date.now();
    const missed = now - this.lastFrameAt - dt;
    this.lastFrameAt = now;
    this.care.lastSimulatedAt = now; // saves always carry the time the state is current to
    if (missed < 5000) return;
    const from = now - missed;
    const sim = simulateGame({ ...this.care, lastSimulatedAt: from }, now);
    for (const e of this.entities) {
      const after = sim.state.daemons.find((d) => d.id === e.daemon.id);
      if (!after) continue;
      e.daemon.needs = after.needs;
      e.daemon.status = after.status;
      e.syncStatus();
    }
    if (elapsedMs(from, now) > 60_000) this.bus.emit("toast", `Welcome back! You were away for ${formatDuration(missed)}.`);
    this.markChanged();
  }

  private markChanged(): void {
    this.bus.emit("changed", undefined);
  }

  private emitState(): void {
    const snap: StateSnapshot = {
      daemons: this.entities.map((e) => ({ id: e.daemon.id, needs: { ...e.daemon.needs }, affection: e.daemon.affection, activity: e.activity })),
      inventory: { ...this.care.inventory },
    };
    this.bus.emit("state", snap);
  }

  private select(e: DaemonEntity | null): void {
    if (this.selected === e) return;
    this.selected?.setSelected(false);
    this.selected = e;
    e?.setSelected(true);
    this.bus.emit("select", e ? e.daemon.id : null);
    this.emitState();
  }

  update(_t: number, dt: number): void {
    for (const e of this.entities) e.update(dt);
    this.catchUpAfterGap(dt);
    this.ambient.update(this.time.now, dt);
    this.sinceSnapshot += dt;
    if (this.sinceSnapshot >= 250) {
      this.sinceSnapshot = 0;
      this.emitState();
    }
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
