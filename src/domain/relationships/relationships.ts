import type { CareState } from "../care/state";
import { bondKey } from "../breeding/breeding";

/** Seconds spent close together needed for each relationship level. */
export const RELATIONSHIP = { friends: 300, closeFriends: 600 };

export type RelLevel = 0 | 1 | 2;
export const REL_NAMES = ["Acquaintances", "Friends", "Close friends"] as const;

export function relLevel(seconds: number): RelLevel {
  return seconds >= RELATIONSHIP.closeFriends ? 2 : seconds >= RELATIONSHIP.friends ? 1 : 0;
}

export const relationshipOf = (s: CareState, a: string, b: string): RelLevel => relLevel(s.bonds[bondKey(a, b)] ?? 0);

/** everyone this daemon is at least friends with, closest first */
export function friendsOf(s: CareState, id: string): { id: string; level: RelLevel }[] {
  const out: { id: string; level: RelLevel; seconds: number }[] = [];
  for (const other of s.daemons) {
    if (other.id === id) continue;
    const seconds = s.bonds[bondKey(id, other.id)] ?? 0;
    const level = relLevel(seconds);
    if (level > 0) out.push({ id: other.id, level, seconds });
  }
  return out.sort((x, y) => y.seconds - x.seconds).map(({ id, level }) => ({ id, level }));
}

/** forget bonds with a daemon that has left (a guest going home) */
export function dropBondsOf(s: CareState, id: string): void {
  for (const k of Object.keys(s.bonds)) if (k.split("|").includes(id)) delete s.bonds[k];
}

/** Daemons close to a friend are a little happier (per hour of company). */
export const COMPANY_HAPPINESS_PER_HOUR = 6;
