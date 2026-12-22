import type { Daemon } from "../creatures/daemon";
import { BALANCE, isRested, tickNeeds, wantsSleep } from "../care/needs";
import type { CareState } from "../care/state";
import { advanceBookings, type BookingEvent } from "../bookings/bookings";
import { rescueIfBroke } from "../economy/shop";
import { discoverForms } from "../journal/journal";
import { maybeTriggerEvent, type GameEventNotice } from "../events/events";
import { hatchDueEggs, naturalBreeding, type BreedingEvent } from "../breeding/breeding";

export const MAX_OFFLINE_MS = 7 * 24 * 3600 * 1000;
const STEP_S = 300;

export type SimEvent =
  | { type: "hungry"; daemonId: string }
  | { type: "dirty"; daemonId: string }
  | { type: "slept"; daemonId: string };

export interface SimulationResult {
  state: CareState;
  events: SimEvent[];
  bookingEvents: BookingEvent[];
  breedingEvents: BreedingEvent[];
  notices: GameEventNotice[];
  elapsedMs: number;
}

/** Elapsed time between two timestamps; clock changes (negative gaps) count as zero and long gaps are capped. */
export function elapsedMs(from: number, now: number, cap = MAX_OFFLINE_MS): number {
  if (!Number.isFinite(from) || !Number.isFinite(now)) return 0;
  return Math.min(cap, Math.max(0, now - from));
}

function simulateDaemon(d: Daemon, seconds: number, events: SimEvent[]): Daemon {
  const out: Daemon = { ...d, needs: { ...d.needs }, ageDays: d.ageDays + seconds / 86400 };
  const startedAwake = out.status === "active";
  const health = out.needs.health;
  let left = seconds;
  while (left > 0) {
    const dt = Math.min(STEP_S, left);
    left -= dt;
    out.needs = tickNeeds(out.needs, out.speciesId, dt * BALANCE.offlineFactor, out.status === "sleeping");
    if (out.status === "active" && wantsSleep(out.needs)) out.status = "sleeping";
    else if (out.status === "sleeping" && isRested(out.needs)) out.status = "active";
  }
  // being away never makes a daemon sicker
  out.needs.health = Math.max(out.needs.health, health);
  if (startedAwake && out.status === "sleeping") events.push({ type: "slept", daemonId: out.id });
  if (out.needs.hunger < BALANCE.neglectThreshold) events.push({ type: "hungry", daemonId: out.id });
  if (out.needs.cleanliness < BALANCE.neglectThreshold) events.push({ type: "dirty", daemonId: out.id });
  return out;
}

/**
 * Catch the whole game up to `now`. Pure and deterministic: the input state is not modified.
 * Later milestones add incubation, bookings and crops here.
 */
export function simulateGame(state: CareState, now: number, timeScale = 1): SimulationResult {
  const ms = elapsedMs(state.lastSimulatedAt, now);
  const events: SimEvent[] = [];
  const next: CareState = structuredClone(state);
  next.daemons = next.daemons.map((d) => simulateDaemon(d, ms / 1000, events));
  next.lastSimulatedAt = Math.max(now, state.lastSimulatedAt);
  // the same inputs always give the same trainers: the random stream is seeded from the schedule
  const bookingEvents = advanceBookings(next, next.lastSimulatedAt, seeded(next.nextOfferAt), timeScale);
  rescueIfBroke(next);
  const rng = seeded(next.nextOfferAt + 1);
  const breedingEvents = [
    ...naturalBreeding(next, next.lastSimulatedAt, ms / 3_600_000, rng, timeScale),
    ...hatchDueEggs(next, next.lastSimulatedAt, rng),
  ];
  discoverForms(next, next.lastSimulatedAt);
  const ev = maybeTriggerEvent(next, next.lastSimulatedAt, rng, timeScale);
  return { state: next, events, bookingEvents, breedingEvents, notices: ev ? [ev] : [], elapsedMs: ms };
}

/** small deterministic PRNG (mulberry32) */
export function seeded(seed: number): () => number {
  let a = Math.floor(seed) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "3h 12m", "45m", "20s" */
export function formatDuration(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}
