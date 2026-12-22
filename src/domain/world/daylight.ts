export interface Daylight {
  /** multiply-blend tint for the whole scene (0xffffff = full daylight) */
  tint: number;
  /** 0 = bright day, 1 = deep night (drives fireflies, lamps...) */
  darkness: number;
}

const NIGHT = 0x56639e;
const DAWN = 0xffd2b0;
const DAY = 0xffffff;
const DUSK = 0xffb98a;

/** [hour, tint]; the last entry wraps back to the first (midnight) */
const KEYS: [number, number][] = [
  [0, NIGHT],
  [5, NIGHT],
  [6.5, DAWN],
  [8, DAY],
  [17, DAY],
  [18.5, DUSK],
  [20.5, NIGHT],
  [24, NIGHT],
];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function mix(c1: number, c2: number, t: number): number {
  const ch = (shift: number) => Math.round(lerp((c1 >> shift) & 255, (c2 >> shift) & 255, t));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

/** Smooth day/night cycle from a local hour of day (0-24, fractions allowed). Pure. */
export function daylightAt(hour: number): Daylight {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && h >= KEYS[i + 1][0]) i++;
  const [h0, c0] = KEYS[i];
  const [h1, c1] = KEYS[i + 1];
  const tint = mix(c0, c1, (h - h0) / (h1 - h0));
  const lum = (((tint >> 16) & 255) + ((tint >> 8) & 255) + (tint & 255)) / 3;
  const nightLum = (((NIGHT >> 16) & 255) + ((NIGHT >> 8) & 255) + (NIGHT & 255)) / 3;
  return { tint, darkness: Math.min(1, Math.max(0, (255 - lum) / (255 - nightLum))) };
}

export function hourOf(date: Date): number {
  return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
}
