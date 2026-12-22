import { createStarterRoster, type Daemon } from "../creatures/daemon";
import type { Booking, Offer } from "../bookings/bookings";
import type { Egg } from "../breeding/breeding";
import { createJournal, type Journal } from "../journal/journal";
import { createStarterInventory, type Inventory } from "./food";

/** Everything the game mutates. Owned by the game, never by React or Phaser objects. */
export interface CareState {
  daemons: Daemon[];
  inventory: Inventory;
  /** epoch ms up to which the game has been simulated */
  lastSimulatedAt: number;
  coins: number;
  reputation: number;
  /** guest bookings in progress */
  bookings: Booking[];
  /** trainers waiting for an answer */
  offers: Offer[];
  nextOfferAt: number;
  /** counter for ids of guests, bookings and offers */
  nextId: number;
  completedBookings: number;
  /** eggs incubating in the nursery */
  eggs: Egg[];
  /** seconds each pair of residents has spent close together (key: sorted ids joined by |) */
  bonds: Record<string, number>;
  journal: Journal;
  nextEventAt: number;
}

export const STARTING_COINS = 100;

export function createCareState(now = Date.now()): CareState {
  return {
    daemons: createStarterRoster(),
    inventory: createStarterInventory(),
    lastSimulatedAt: now,
    coins: STARTING_COINS,
    reputation: 0,
    bookings: [],
    offers: [],
    nextOfferAt: now + 10_000, // the first trainer turns up almost immediately
    nextId: 1,
    completedBookings: 0,
    eggs: [],
    bonds: {},
    journal: createJournal(),
    nextEventAt: now + 30 * 60_000,
  };
}
