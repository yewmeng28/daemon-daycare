import type { CollisionGrid } from "../world/collision";
import { findPath, type Point } from "../world/pathfinding";
import { pauseDuration, pickWanderTarget, type Rng } from "./wander";
import type { Behaviour } from "./personality";

export const NEUTRAL: Behaviour = { pauseMul: 1, rangeMul: 1, speedMul: 1, social: 0, petMul: 1, playMul: 1 };
const BASE_RADIUS = 170;

export type Activity = "Resting" | "Wandering";

export const WALK_SPEED = 26; // px / second

/** Autonomous wandering state machine, free of Phaser: rest, pick a spot, path there, rest again. */
export class Wanderer {
  x: number;
  y: number;
  activity: Activity = "Resting";
  /** true while the last horizontal move was to the right */
  facingRight = false;
  /** while true the daemon stays put instead of starting new wanders (eating, sleeping, reacting) */
  held = false;
  private speedMul = 1;
  private path: Point[] = [];
  private pauseLeft: number;

  constructor(
    start: Point,
    private readonly grid: CollisionGrid,
    private readonly rng: Rng,
    private readonly behaviour: Behaviour = NEUTRAL,
    /** where a friend is, if it has one worth visiting (optional) */
    private readonly findCompany?: (from: Point) => Point | null,
  ) {
    [this.x, this.y] = start;
    this.pauseLeft = this.pause() * rng();
  }

  private pause(): number {
    return pauseDuration(this.rng) * this.behaviour.pauseMul;
  }

  get hasPath(): boolean {
    return this.path.length > 0;
  }

  /** advance by dtMs; returns true if the activity changed */
  update(dtMs: number): boolean {
    const before = this.activity;
    if (this.path.length === 0) {
      if (this.held) return false;
      this.pauseLeft -= dtMs;
      if (this.pauseLeft <= 0) this.startWander();
    } else {
      this.follow(dtMs / 1000);
    }
    return before !== this.activity;
  }

  /** head straight for a spot (food, bed). Returns false if unreachable. */
  goTo(target: Point, speedMul = 1.8): boolean {
    const path = findPath(this.grid, [this.x, this.y], target);
    if (!path) return false;
    this.path = path;
    this.speedMul = speedMul;
    this.activity = "Wandering";
    return true;
  }

  /** drop the current walk and stand still */
  stop(): void {
    this.path = [];
    this.activity = "Resting";
    this.pauseLeft = this.pause();
  }

  /** put the daemon at a spot instantly (e.g. onto its bed) */
  place(p: Point): void {
    [this.x, this.y] = p;
  }

  private startWander(): void {
    const company = this.findCompany && this.rng() < this.behaviour.social ? this.findCompany([this.x, this.y]) : null;
    const target = company ?? pickWanderTarget(this.grid, [this.x, this.y], BASE_RADIUS * this.behaviour.rangeMul, this.rng);
    const path = target ? findPath(this.grid, [this.x, this.y], target) : null;
    if (path && path.length) {
      this.path = path;
      this.speedMul = 1;
      this.activity = "Wandering";
    } else {
      this.pauseLeft = 800;
    }
  }

  private follow(dt: number): void {
    let budget = WALK_SPEED * this.speedMul * this.behaviour.speedMul * dt;
    while (budget > 0 && this.path.length) {
      const [tx, ty] = this.path[0];
      const dx = tx - this.x;
      const dy = ty - this.y;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dx) > 0.5) this.facingRight = dx > 0;
      if (dist <= budget) {
        this.x = tx;
        this.y = ty;
        budget -= dist;
        this.path.shift();
      } else {
        this.x += (dx / dist) * budget;
        this.y += (dy / dist) * budget;
        budget = 0;
      }
    }
    if (this.path.length === 0) {
      this.pauseLeft = this.pause();
      this.activity = "Resting";
    }
  }
}
