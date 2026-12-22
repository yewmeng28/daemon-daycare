import { createDaemon, type Daemon } from "../creatures/daemon";
import { SPECIES_IDS, type SpeciesId } from "../creatures/species";
import type { Rng } from "../creatures/wander";
import type { CareState } from "../care/state";
import { dropBondsOf } from "../relationships/relationships";
import { logEntry } from "../journal/journal";
import { GIFT_EGG_CHANCE, giftEgg } from "../breeding/breeding";
import { MAX_DAEMONS } from "../limits";
import { GUEST_NAMES, TRAINERS } from "./trainers";

const MIN = 60_000;

export interface Offer {
  id: string;
  trainer: string;
  trainerNote: string;
  speciesId: SpeciesId;
  guestName: string;
  /** real-time length of the stay, already including the time scale */
  durationMs: number;
  baseReward: number;
}

export interface Booking {
  id: string;
  daemonId: string;
  trainer: string;
  startAt: number;
  endAt: number;
  baseReward: number;
}

export type BookingEvent =
  | { type: "offer"; guestName: string; trainer: string }
  | { type: "completed"; name: string; trainer: string; stars: 1 | 2 | 3; reward: number; reputation: number; gift: boolean };

/** reputation needed for each level (level 1 at 0 points) */
export const REPUTATION_STEPS = [0, 10, 25, 50, 100];
export const MAX_OFFERS = 3;

export function reputationLevel(rep: number): number {
  let lvl = 1;
  REPUTATION_STEPS.forEach((t, i) => {
    if (rep >= t) lvl = i + 1;
  });
  return lvl;
}

/** better reputation, more guests at once */
export const maxGuests = (rep: number): number => 1 + reputationLevel(rep);
/** better reputation, better pay */
export const rewardMultiplier = (rep: number): number => 1 + 0.1 * (reputationLevel(rep) - 1);

/** How well a guest was looked after: mean of the needs a player controls, 0-100. */
export function careScore(d: Daemon): number {
  const n = d.needs;
  return (n.hunger + n.happiness + n.cleanliness + n.health) / 4;
}

export function starsFor(score: number): 1 | 2 | 3 {
  return score >= 75 ? 3 : score >= 45 ? 2 : 1;
}

const STAR_PAY = { 1: 0.6, 2: 1, 3: 1.5 } as const;
const STAR_REP = { 1: -1, 2: 1, 3: 3 } as const;

export const guestCount = (s: CareState): number => s.daemons.filter((d) => d.ownership.kind === "guest").length;

const pick = <T>(arr: T[], rng: Rng): T => arr[Math.floor(rng() * arr.length) % arr.length];

/**
 * A new trainer arrives. `timeScale` > 1 shortens every stay (used for playtesting); the pay stays that of
 * the nominal length so shortened games are not cheaper.
 */
export function makeOffer(s: CareState, rng: Rng, timeScale = 1): Offer {
  const nominalMin = 30 + Math.floor(rng() * 5) * 30; // 30 - 150 minutes
  const trainer = pick(TRAINERS, rng);
  return {
    id: `o${s.nextId++}`,
    trainer: trainer.name,
    trainerNote: trainer.note,
    speciesId: pick(SPECIES_IDS, rng),
    guestName: pick(GUEST_NAMES, rng),
    durationMs: (nominalMin * MIN) / timeScale,
    baseReward: Math.round(20 + nominalMin * 0.9),
  };
}

export interface Outcome {
  ok: boolean;
  message: string;
  daemon?: Daemon;
}

export function acceptOffer(s: CareState, offerId: string, now: number): Outcome {
  const offer = s.offers.find((o) => o.id === offerId);
  if (!offer) return { ok: false, message: "That booking is no longer available." };
  if (guestCount(s) >= maxGuests(s.reputation)) return { ok: false, message: "No room for another guest yet. Raise your reputation or wait for a guest to leave." };
  if (s.daemons.length >= MAX_DAEMONS) return { ok: false, message: "The daycare is full." };
  const daemon = createDaemon(`g${s.nextId++}`, offer.guestName, offer.speciesId, { kind: "guest", owner: offer.trainer }, 5);
  s.daemons.push(daemon);
  s.offers = s.offers.filter((o) => o.id !== offerId);
  s.bookings.push({
    id: `b${s.nextId++}`,
    daemonId: daemon.id,
    trainer: offer.trainer,
    startAt: now,
    endAt: now + offer.durationMs,
    baseReward: offer.baseReward,
  });
  return { ok: true, message: `${offer.trainer} leaves ${offer.guestName} in your care.`, daemon };
}

export function declineOffer(s: CareState, offerId: string): void {
  s.offers = s.offers.filter((o) => o.id !== offerId);
}

/** Return every guest whose stay is over and pay out. Mutates `s`. */
export function completeDueBookings(s: CareState, now: number, rng: Rng = Math.random, timeScale = 1): BookingEvent[] {
  const events: BookingEvent[] = [];
  for (const b of [...s.bookings]) {
    if (b.endAt > now) continue;
    const guest = s.daemons.find((d) => d.id === b.daemonId);
    s.bookings = s.bookings.filter((x) => x.id !== b.id);
    if (!guest) continue;
    const stars = starsFor(careScore(guest));
    const reward = Math.round(b.baseReward * STAR_PAY[stars] * rewardMultiplier(s.reputation));
    const before = s.reputation;
    s.reputation = Math.max(0, s.reputation + STAR_REP[stars]);
    s.coins += reward;
    s.completedBookings += 1;
    s.daemons = s.daemons.filter((d) => d.id !== guest.id);
    dropBondsOf(s, guest.id);
    logEntry(s, "booking", `${guest.name} went home with ${b.trainer} (${stars} star${stars > 1 ? "s" : ""}, +${reward} coins).`, now);
    if (s.completedBookings % 5 === 0) logEntry(s, "milestone", `${s.completedBookings} guests cared for!`, now);
    // a trainer who is delighted may leave a thank-you egg of their Daemon's species
    const gift = stars === 3 && rng() < GIFT_EGG_CHANCE && giftEgg(s, guest.speciesId, b.trainer, now, rng, timeScale) !== null;
    if (gift) logEntry(s, "booking", `${b.trainer} left an egg as a thank-you gift.`, now);
    events.push({ type: "completed", name: guest.name, trainer: b.trainer, stars, reward, reputation: s.reputation - before, gift });
  }
  return events;
}

/** New trainers show up over time (never a backlog while the board is full). Mutates `s`. */
export function arriveTrainers(s: CareState, now: number, rng: Rng, timeScale = 1): BookingEvent[] {
  const events: BookingEvent[] = [];
  let guard = 0;
  while (s.nextOfferAt <= now && guard++ < 50) {
    if (s.offers.length < MAX_OFFERS) {
      const o = makeOffer(s, rng, timeScale);
      s.offers.push(o);
      events.push({ type: "offer", guestName: o.guestName, trainer: o.trainer });
    }
    const gap = (25 + rng() * 20) * MIN / timeScale;
    s.nextOfferAt += gap;
    if (s.nextOfferAt <= now && s.offers.length >= MAX_OFFERS) s.nextOfferAt = now + gap;
  }
  return events;
}

export function advanceBookings(s: CareState, now: number, rng: Rng, timeScale = 1): BookingEvent[] {
  return [...completeDueBookings(s, now, rng, timeScale), ...arriveTrainers(s, now, rng, timeScale)];
}


