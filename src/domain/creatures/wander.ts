import type { CollisionGrid } from "../world/collision";
import type { Point } from "../world/pathfinding";

export type Rng = () => number;

/** How long (ms) a daemon pauses before choosing its next walk. */
export function pauseDuration(rng: Rng): number {
  return 1500 + rng() * 4500;
}

/** Pick a free spot within `radius` px of `from` (falls back to anywhere free). Pure: the RNG is injected. */
export function pickWanderTarget(grid: CollisionGrid, from: Point, radius: number, rng: Rng): Point | null {
  for (let i = 0; i < 24; i++) {
    const a = rng() * Math.PI * 2;
    const d = 24 + rng() * radius;
    const x = from[0] + Math.cos(a) * d;
    const y = from[1] + Math.sin(a) * d * 0.7; // walk areas are wider than tall
    if (!grid.isBlocked(x, y)) return [x, y];
  }
  return grid.nearestFree(from[0] + (rng() - 0.5) * radius, from[1] + (rng() - 0.5) * radius);
}
