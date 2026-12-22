import type { CareState } from "../care/state";
import { FOOD_IDS, FOODS } from "../care/food";
import type { Rng } from "../creatures/wander";
import { clampNeeds } from "../care/needs";
import { logEntry } from "../journal/journal";

const MIN = 60_000;

export interface GameEventNotice {
  title: string;
  text: string;
}

interface EventDef {
  id: string;
  title: string;
  run(s: CareState, rng: Rng): string;
}

const EVENTS: EventDef[] = [
  {
    id: "berry_shower",
    title: "Berry shower",
    run(s, rng) {
      const f = FOOD_IDS[Math.floor(rng() * FOOD_IDS.length)];
      s.inventory[f] += 3;
      return `Treats rained from the trees: +3 ${FOODS[f].name}.`;
    },
  },
  {
    id: "sunny_picnic",
    title: "Sunny picnic",
    run(s) {
      s.daemons.forEach((d) => (d.needs = clampNeeds({ ...d.needs, happiness: d.needs.happiness + 12 })));
      return "A warm picnic cheered everyone up.";
    },
  },
  {
    id: "wandering_merchant",
    title: "Wandering merchant",
    run(s) {
      s.coins += 30;
      return "A merchant bought your lemonade: +30 coins.";
    },
  },
  {
    id: "bubble_bath",
    title: "Bubble drift",
    run(s) {
      s.daemons.forEach((d) => (d.needs = clampNeeds({ ...d.needs, cleanliness: d.needs.cleanliness + 20 })));
      return "Soap bubbles floated through the yard. Everyone is a little cleaner.";
    },
  },
];

export const EVENT_INTERVAL = { minMs: 40 * MIN, spanMs: 50 * MIN };

export const nextEventDelay = (rng: Rng, timeScale = 1): number => (EVENT_INTERVAL.minMs + rng() * EVENT_INTERVAL.spanMs) / timeScale;

/** Occasional pleasant surprises. At most one per call (no backlog after time away). Mutates `s`. */
export function maybeTriggerEvent(s: CareState, now: number, rng: Rng, timeScale = 1): GameEventNotice | null {
  if (now < s.nextEventAt) return null;
  s.nextEventAt = now + nextEventDelay(rng, timeScale);
  const ev = EVENTS[Math.floor(rng() * EVENTS.length)];
  const text = ev.run(s, rng);
  s.journal.stats.eventsSeen += 1;
  logEntry(s, "event", `${ev.title}: ${text}`, now);
  return { title: ev.title, text };
}
