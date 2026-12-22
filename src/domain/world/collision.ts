/** World geometry shared by Phaser and tests. All coordinates are world pixels, y grows downward. */
export type Rect = [x0: number, y0: number, x1: number, y1: number];

export interface WorldLayout {
  size: [number, number];
  /** walkable bounds for a daemon's feet */
  walk: Rect;
  obstacles: Rect[];
  hotspots: Record<string, [number, number]>;
}

/** Foot-print of a standing daemon, matching the art: wide and shallow so it can pass behind/in front of props. */
export const FOOT = { left: 8, right: 8, up: 4, down: 2 };

export function overlapsObstacle(x: number, y: number, obstacles: Rect[]): boolean {
  for (const [a, b, c, d] of obstacles) {
    if (x + FOOT.right > a && x - FOOT.left < c && y + FOOT.down > b && y - FOOT.up < d) return true;
  }
  return false;
}

/** Tile collision grid. A cell is blocked if a daemon standing at its centre would overlap an obstacle or leave the walk area. */
export class CollisionGrid {
  readonly cols: number;
  readonly rows: number;
  private readonly blockedCells: Uint8Array;

  constructor(
    readonly layout: WorldLayout,
    readonly cell = 8,
  ) {
    this.cols = Math.ceil(layout.size[0] / cell);
    this.rows = Math.ceil(layout.size[1] / cell);
    this.blockedCells = new Uint8Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const [x, y] = this.center(c, r);
        if (!this.insideWalk(x, y) || overlapsObstacle(x, y, layout.obstacles)) this.blockedCells[r * this.cols + c] = 1;
      }
    }
  }

  private insideWalk(x: number, y: number): boolean {
    const [x0, y0, x1, y1] = this.layout.walk;
    return x >= x0 && x <= x1 && y >= y0 && y <= y1;
  }

  center(c: number, r: number): [number, number] {
    return [c * this.cell + this.cell / 2, r * this.cell + this.cell / 2];
  }

  cellOf(x: number, y: number): [number, number] {
    return [
      Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cell))),
      Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cell))),
    ];
  }

  isCellBlocked(c: number, r: number): boolean {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) return true;
    return this.blockedCells[r * this.cols + c] === 1;
  }

  isBlocked(x: number, y: number): boolean {
    const [c, r] = this.cellOf(x, y);
    return this.isCellBlocked(c, r);
  }

  /** nearest unblocked cell centre to (x, y), searching outward in rings */
  nearestFree(x: number, y: number): [number, number] | null {
    const [c0, r0] = this.cellOf(x, y);
    for (let rad = 0; rad < Math.max(this.cols, this.rows); rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.max(Math.abs(dc), Math.abs(dr)) !== rad) continue;
          if (!this.isCellBlocked(c0 + dc, r0 + dr)) return this.center(c0 + dc, r0 + dr);
        }
      }
    }
    return null;
  }
}
