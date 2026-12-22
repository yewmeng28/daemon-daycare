import type { CollisionGrid } from "./collision";

export type Point = [number, number];

interface Node {
  i: number;
  f: number;
}

/** Minimal binary min-heap keyed on f. */
class Heap {
  private a: Node[] = [];
  get size(): number {
    return this.a.length;
  }
  push(n: Node): void {
    const a = this.a;
    a.push(n);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= a[i].f) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop(): Node {
    const a = this.a;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l].f < a[m].f) m = l;
        if (r < a.length && a[r].f < a[m].f) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

const DIRS: [number, number, number][] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

/** 8-way A* over the collision grid; no corner cutting. Returns waypoints in world px (excluding the start), or null. */
export function findPath(grid: CollisionGrid, from: Point, to: Point): Point[] | null {
  const [sc, sr] = grid.cellOf(from[0], from[1]);
  const [gc, gr] = grid.cellOf(to[0], to[1]);
  if (grid.isCellBlocked(gc, gr)) return null;
  const idx = (c: number, r: number) => r * grid.cols + c;
  const goal = idx(gc, gr);
  const g = new Float32Array(grid.cols * grid.rows).fill(Infinity);
  const prev = new Int32Array(grid.cols * grid.rows).fill(-1);
  const closed = new Uint8Array(grid.cols * grid.rows);
  const h = (c: number, r: number) => {
    const dx = Math.abs(c - gc);
    const dy = Math.abs(r - gr);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  const open = new Heap();
  g[idx(sc, sr)] = 0;
  open.push({ i: idx(sc, sr), f: h(sc, sr) });
  while (open.size) {
    const { i } = open.pop();
    if (closed[i]) continue;
    closed[i] = 1;
    if (i === goal) break;
    const c = i % grid.cols;
    const r = (i / grid.cols) | 0;
    for (const [dc, dr, cost] of DIRS) {
      const nc = c + dc;
      const nr = r + dr;
      if (grid.isCellBlocked(nc, nr)) continue;
      if (dc !== 0 && dr !== 0 && (grid.isCellBlocked(c + dc, r) || grid.isCellBlocked(c, r + dr))) continue;
      const ni = idx(nc, nr);
      const ng = g[i] + cost;
      if (ng < g[ni]) {
        g[ni] = ng;
        prev[ni] = i;
        open.push({ i: ni, f: ng + h(nc, nr) });
      }
    }
  }
  if (prev[goal] === -1 && goal !== idx(sc, sr)) return null;
  const cells: Point[] = [];
  for (let i = goal; i !== -1 && i !== idx(sc, sr); i = prev[i]) cells.push(grid.center(i % grid.cols, (i / grid.cols) | 0));
  return cells.reverse();
}
