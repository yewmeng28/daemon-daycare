export interface Prop {
  x: number;
  y: number;
  w: number;
  h: number;
  baseY: number;
  atlasY: number;
}

/** Render depth from a ground-contact line: lower on screen = in front. Props and daemons share this. */
export function depthFor(baseY: number): number {
  return baseY;
}

/** True if an entity standing at footY should be drawn in front of a prop with the given base line. */
export function isInFront(footY: number, propBaseY: number): boolean {
  return footY > propBaseY;
}
