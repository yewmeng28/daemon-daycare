import { describe, expect, it } from "vitest";
import layout from "../fixtures/layout.json";
import { CollisionGrid, type WorldLayout } from "../../src/domain/world/collision";
import { findPath } from "../../src/domain/world/pathfinding";
import { pickWanderTarget } from "../../src/domain/creatures/wander";

const L = layout as unknown as WorldLayout;
const grid = new CollisionGrid(L);

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("CollisionGrid", () => {
  it("blocks the building, the pond and anywhere outside the walk area", () => {
    expect(grid.isBlocked(380, 100)).toBe(true); // building
    expect(grid.isBlocked(648, 376)).toBe(true); // pond
    expect(grid.isBlocked(5, 5)).toBe(true); // outside
  });
  it("leaves the paths open and the benches' seats blocked", () => {
    expect(grid.isBlocked(300, 260)).toBe(false);
    expect(grid.isBlocked(330, 231)).toBe(true);
  });
  it("finds the nearest free cell from a blocked point", () => {
    const p = grid.nearestFree(380, 100)!;
    expect(grid.isBlocked(p[0], p[1])).toBe(false);
  });
});

describe("findPath", () => {
  it("routes around obstacles without entering a blocked cell", () => {
    const path = findPath(grid, [120, 200], [600, 250])!;
    expect(path).not.toBeNull();
    for (const [x, y] of path) expect(grid.isBlocked(x, y)).toBe(false);
    const end = path[path.length - 1];
    expect(Math.hypot(end[0] - 600, end[1] - 250)).toBeLessThan(8);
  });
  it("returns null for a blocked goal", () => {
    expect(findPath(grid, [120, 200], [648, 376])).toBeNull();
  });
  it("returns an empty path when already there", () => {
    expect(findPath(grid, [120, 200], [121, 201])).toEqual([]);
  });
});

describe("pickWanderTarget", () => {
  it("always returns a free spot", () => {
    const rng = mulberry(7);
    for (let i = 0; i < 200; i++) {
      const t = pickWanderTarget(grid, [300, 260], 160, rng)!;
      expect(grid.isBlocked(t[0], t[1])).toBe(false);
    }
  });
});

import { Wanderer } from "../../src/domain/creatures/wanderer";

describe("Wanderer", () => {
  it("rests, walks and never steps into a blocked cell or through a prop", () => {
    const w = new Wanderer([300, 260], grid, mulberry(3));
    let walked = 0;
    let changes = 0;
    for (let i = 0; i < 20000; i++) {
      if (w.update(50)) changes++;
      expect(grid.isBlocked(w.x, w.y)).toBe(false);
      if (w.activity === "Wandering") walked++;
    }
    expect(walked).toBeGreaterThan(0);
    expect(changes).toBeGreaterThan(4);
  });
  it("actually moves away from its start", () => {
    const w = new Wanderer([300, 260], grid, mulberry(11));
    let far = 0;
    for (let i = 0; i < 6000; i++) {
      w.update(50);
      far = Math.max(far, Math.hypot(w.x - 300, w.y - 260));
    }
    expect(far).toBeGreaterThan(40);
  });
});
