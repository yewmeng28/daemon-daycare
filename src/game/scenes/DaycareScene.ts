import Phaser from "phaser";
import { SPECIES } from "../../domain/creatures/species";
import { feed, canFeed, groom, pet, play } from "../../domain/care/actions";
import { FOODS } from "../../domain/care/food";
import { createCareState, type CareState } from "../../domain/care/state";
import { isRested } from "../../domain/care/needs";
import { elapsedMs, formatDuration, simulateGame } from "../../domain/simulation/simulate";
import { acceptOffer, advanceBookings, declineOffer, type BookingEvent } from "../../domain/bookings/bookings";
import { buyFood, rescueIfBroke } from "../../domain/economy/shop";
import type { Daemon } from "../../domain/creatures/daemon";
import { bookingTimeScale } from "../../utils/params";
import { bondLevel, formOf, petsToNextStage, stageOf, type Stage } from "../../domain/creatures/evolution";
import { SPECIES as SPECIES_TABLE } from "../../domain/creatures/species";
import { COMPANY_HAPPINESS_PER_HOUR, REL_NAMES, friendsOf, relationshipOf } from "../../domain/relationships/relationships";
import { discoverForms, logEntry, noteEvolution } from "../../domain/journal/journal";
import { maybeTriggerEvent } from "../../domain/events/events";
import { clampNeeds } from "../../domain/care/needs";
import {
  BREEDING, addBond, bondSeconds, breedSupervised, eligibility, hatchDueEggs, isAdult, isResident, naturalBreeding, successChance, warmEgg,
  type BreedingEvent,
} from "../../domain/breeding/breeding";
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
  private bookingScale = 1;
  private sinceBookingTick = 0;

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
    this.bookingScale = bookingTimeScale();
  }

  create(): void {
    this.layout = this.cache.json.get("layout") as Layout;
    this.grid = new CollisionGrid(this.layout);
    this.add.image(0, 0, "bg").setOrigin(0, 0).setDepth(-1);
    this.cameras.main.setBounds(0, 0, this.layout.size[0], this.layout.size[1]);

    this.buildProps();
    this.buildHotspots();
    this.shimmer = this.add.graphics().setDepth(0);
    discoverForms(this.care, Date.now()); // everyone present at the start counts as met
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
    this.care.daemons.forEach((d) => this.spawnEntity(d));
  }

  /** residents start around the lawn, guests walk in through the door */
  private spawnEntity(d: Daemon, near?: [number, number]): DaemonEntity {
    const i = this.entities.length;
    const lawn: [number, number][] = [
      [200, 250],
      [560, 270],
      [330, 330],
      [450, 300],
      [250, 200],
      [500, 230],
      [140, 300],
      [620, 220],
    ];
    const at = near ?? (d.ownership.kind === "guest" ? [this.layout.hotspots.door[0], this.layout.hotspots.door[1] + 36] : lawn[i % lawn.length]);
    const [x, y] = this.grid.nearestFree(at[0], at[1])!;
    const [gx, gy] = this.layout.hotspots.gate;
    const bed = this.grid.nearestFree(gx + ((i % 5) - 2) * 18, gy + 10) ?? [x, y];
    const e = new DaemonEntity(
      this, d, x, y, this.grid, Math.random, bed, this.timeScale,
      (en) => this.tapDaemon(en),
      (en) => this.companyFor(en),
      (en, from, to) => this.onEvolved(en, from, to),
    );
    this.entities.push(e);
    return e;
  }

  private removeEntity(id: string): void {
    const e = this.entities.find((en) => en.daemon.id === id);
    if (!e) return;
    if (this.selected === e) this.select(null);
    this.entities = this.entities.filter((en) => en !== e);
    e.destroy();
  }

  private showBookingEvents(events: BookingEvent[]): void {
    for (const ev of events) {
      if (ev.type === "offer") {
        playSfx("tap");
        this.bus.emit("toast", `${ev.trainer} would like to book ${ev.guestName}. Check Bookings.`);
      } else {
        playSfx("yum");
        const stars = "★".repeat(ev.stars) + "☆".repeat(3 - ev.stars);
        this.bus.emit("toast", `${ev.name} went home with ${ev.trainer}. ${stars} +${ev.reward} coins${ev.gift ? " and a thank-you egg!" : ""}`);
      }
    }
  }

  private showBreedingEvents(events: BreedingEvent[]): void {
    for (const ev of events) {
      if (ev.type === "egg") {
        playSfx("yum");
        this.bus.emit("toast", `${ev.parents[0]} and ${ev.parents[1]} have been inseparable... there is a new egg in the nursery!`);
      } else {
        const [gx, gy] = this.layout.hotspots.gate;
        const baby = this.care.daemons.find((d) => d.id === ev.daemonId);
        if (baby && !this.entities.some((e) => e.daemon === baby)) this.spawnEntity(baby, [gx + 20, gy + 30]).float("🥚", "#fff4a8");
        playSfx("yum");
        this.bus.emit("toast", `An egg hatched: say hello to ${ev.name} the ${SPECIES[ev.speciesId].name}!`);
      }
    }
  }

  private handleEconomy(c: Command): void {
    if (c.type === "breed") {
      const r = breedSupervised(this.care, c.a, c.b, Date.now(), Math.random, this.bookingScale);
      playSfx(r.ok ? "yum" : "no");
      this.bus.emit("toast", r.message);
    } else if (c.type === "warmEgg") {
      const r = warmEgg(this.care, c.eggId, Date.now(), this.bookingScale);
      playSfx(r.ok ? "pet" : "no");
      this.bus.emit("toast", r.message);
    } else if (c.type === "acceptOffer") {
      const r = acceptOffer(this.care, c.offerId, Date.now());
      if (!r.ok) {
        playSfx("no");
      } else {
        this.spawnEntity(r.daemon!);
        playSfx("yum");
      }
      this.bus.emit("toast", r.message);
    } else if (c.type === "declineOffer") {
      declineOffer(this.care, c.offerId);
    } else if (c.type === "buyFood") {
      const r = buyFood(this.care, c.food);
      playSfx(r.ok ? "tap" : "no");
      this.bus.emit("toast", r.message);
    }
    this.emitState();
    this.markChanged();
  }

  /** a spot next to a friend (closest friends first), if it has one in the daycare */
  private companyFor(e: DaemonEntity): [number, number] | null {
    for (const f of friendsOf(this.care, e.daemon.id)) {
      const other = this.entities.find((en) => en.daemon.id === f.id);
      if (!other) continue;
      return this.grid.nearestFree(other.x + (Math.random() - 0.5) * 40, other.y + 10 + Math.random() * 10);
    }
    return null;
  }

  private onEvolved(e: DaemonEntity, from: Stage, to: Stage): void {
    const forms = SPECIES_TABLE[e.daemon.speciesId].forms;
    noteEvolution(this.care, e.daemon.name, forms[from - 1].name, forms[to - 1].name, Date.now());
    discoverForms(this.care, Date.now());
    playSfx("yum");
    this.bus.emit("toast", `${e.daemon.name} evolved into ${forms[to - 1].name}!`);
    this.emitState();
    this.markChanged();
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
    if ("eggId" in c || "offerId" in c || c.type === "buyFood" || c.type === "breed") return this.handleEconomy(c);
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
      this.care.journal.stats.petsGiven += 1;
      e.petFx();
      playSfx("pet");
      this.bus.emit("toast", r.message);
    } else if (c.type === "play") {
      if (!e.isFree) return refuse(`${d.name} is busy.`);
      const r = play(d);
      if (!r.ok) return refuse(r.message);
      e.playFx();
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
    const sim = simulateGame({ ...this.care, lastSimulatedAt: from }, now, this.bookingScale);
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

  private tickBookings(now: number): void {
    const events = advanceBookings(this.care, now, Math.random, this.bookingScale);
    const broke = rescueIfBroke(this.care);
    // completed guests have already left the roster; drop their sprites
    for (const e of [...this.entities]) if (!this.care.daemons.includes(e.daemon)) this.removeEntity(e.daemon.id);
    if (broke) this.bus.emit("toast", "A neighbour dropped by with a few coins for supplies.");
    const nursery = this.tickNursery(now);
    if (events.length || broke || nursery.length) {
      this.showBookingEvents(events);
      this.showBreedingEvents(nursery);
      this.emitState();
      this.markChanged();
    }
  }

  /** residents that spend time near each other bond; bonded pairs may start a family; eggs hatch */
  private tickNursery(now: number): BreedingEvent[] {
    const scale = this.bookingScale;
    const awake = this.entities.filter((e) => !e.isSleeping);
    for (let i = 0; i < awake.length; i++) {
      for (let j = i + 1; j < awake.length; j++) {
        const [a, b] = [awake[i].daemon, awake[j].daemon];
        if (Math.hypot(awake[i].x - awake[j].x, awake[i].y - awake[j].y) >= BREEDING.nearPx) continue;
        const before = relationshipOf(this.care, a.id, b.id);
        addBond(this.care, a.id, b.id, scale);
        const after = relationshipOf(this.care, a.id, b.id);
        // time with a friend is good for the mood
        for (const d of [a, b]) {
          if (after > 0) d.needs = clampNeeds({ ...d.needs, happiness: d.needs.happiness + (COMPANY_HAPPINESS_PER_HOUR / 3600) * scale });
        }
        if (after > before) {
          logEntry(this.care, "friendship", `${a.name} and ${b.name} became ${REL_NAMES[after].toLowerCase()}.`, now);
          this.bus.emit("toast", `${a.name} and ${b.name} are now ${REL_NAMES[after].toLowerCase()}!`);
        }
      }
    }
    for (const name of discoverForms(this.care, now)) this.bus.emit("toast", `Journal: discovered ${name}!`);
    const notice = maybeTriggerEvent(this.care, now, Math.random, scale);
    if (notice) {
      this.bus.emit("toast", `${notice.title}: ${notice.text}`);
      playSfx("yum");
    }
    const rng = Math.random;
    return [...naturalBreeding(this.care, now, scale / 3600, rng, scale), ...hatchDueEggs(this.care, now, rng)];
  }

  private markChanged(): void {
    this.bus.emit("changed", undefined);
  }

  private pairViews(): StateSnapshot["pairs"] {
    const res = this.care.daemons.filter(isResident);
    const now = Date.now();
    const out: StateSnapshot["pairs"] = [];
    for (let i = 0; i < res.length; i++) {
      for (let j = i + 1; j < res.length; j++) {
        const [a, b] = [res[i], res[j]];
        const el = eligibility(this.care, a, b, now);
        out.push({
          a: a.id, b: b.id, aName: a.name, bName: b.name, ok: el.ok, reason: el.reason,
          chance: Math.round(successChance(a, b) * 100),
          bondPct: Math.min(100, Math.round((bondSeconds(this.care, a.id, b.id) / BREEDING.bondNeeded) * 100)),
        });
      }
    }
    return out;
  }

  private emitState(): void {
    const snap: StateSnapshot = {
      daemons: this.entities.map((e) => ({ id: e.daemon.id, needs: { ...e.daemon.needs }, affection: e.daemon.affection, activity: e.activity })),
      inventory: { ...this.care.inventory },
      coins: this.care.coins,
      reputation: this.care.reputation,
      offers: this.care.offers.map((o) => ({ ...o })),
      bookings: this.care.bookings.map((b) => {
        const d = this.care.daemons.find((x) => x.id === b.daemonId);
        return { id: b.id, daemonId: b.daemonId, name: d?.name ?? "?", speciesId: d?.speciesId ?? "borkchoy", trainer: b.trainer, endAt: b.endAt, reward: b.baseReward };
      }),
      eggs: this.care.eggs.map((e) => ({
        id: e.id,
        parents: e.parentIds.map((id) => this.care.daemons.find((d) => d.id === id)?.name ?? "?") as [string, string],
        gift: e.gift,
        createdAt: e.createdAt,
        hatchAt: e.hatchAt,
        nextWarmAt: e.nextWarmAt,
      })),
      pairs: this.pairViews(),
      journal: { discovered: Object.keys(this.care.journal.discovered), entries: this.care.journal.entries.slice(-30), stats: { ...this.care.journal.stats } },
      roster: this.care.daemons.map((d) => ({
        id: d.id,
        name: d.name,
        speciesId: d.speciesId,
        ownership: d.ownership.kind,
        owner: d.ownership.kind === "guest" ? d.ownership.owner : undefined,
        ageDays: d.ageDays,
        personality: d.personality,
        adult: isAdult(d),
        formName: formOf(d).name,
        stage: stageOf(d),
        bondLevel: bondLevel(d.pets),
        petsToNext: petsToNextStage(d),
        friends: friendsOf(this.care, d.id).flatMap((f) => {
          const other = this.care.daemons.find((x) => x.id === f.id);
          return other ? [{ name: other.name, level: f.level as 1 | 2 }] : [];
        }),
        parentNames: d.parentIds?.map((id) => this.care.daemons.find((x) => x.id === id)?.name ?? "a Daemon that has since moved on"),
      })),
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
    this.sinceBookingTick += dt;
    if (this.sinceBookingTick >= 1000) {
      this.sinceBookingTick = 0;
      this.tickBookings(Date.now());
    }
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
