import type { CareState } from "../care/state";
import { ALL_FORMS } from "../creatures/species";
import { formOf } from "../creatures/evolution";

export type JournalKind = "discovery" | "hatch" | "evolution" | "booking" | "friendship" | "event" | "milestone";

export interface JournalEntry {
  at: number;
  kind: JournalKind;
  text: string;
}

export interface Journal {
  /** form art keys the player has seen, with the time they were first seen */
  discovered: Record<string, number>;
  entries: JournalEntry[];
  stats: { eggsHatched: number; evolutions: number; petsGiven: number; eventsSeen: number };
}

export const MAX_ENTRIES = 80;

export const createJournal = (): Journal => ({
  discovered: {},
  entries: [],
  stats: { eggsHatched: 0, evolutions: 0, petsGiven: 0, eventsSeen: 0 },
});

export function logEntry(s: CareState, kind: JournalKind, text: string, now: number): void {
  s.journal.entries.push({ at: now, kind, text });
  if (s.journal.entries.length > MAX_ENTRIES) s.journal.entries.splice(0, s.journal.entries.length - MAX_ENTRIES);
}

/** Record every form currently in the daycare; returns the newly discovered form names. */
export function discoverForms(s: CareState, now: number): string[] {
  const found: string[] = [];
  for (const d of s.daemons) {
    const f = formOf(d);
    if (s.journal.discovered[f.art] === undefined) {
      s.journal.discovered[f.art] = now;
      found.push(f.name);
      logEntry(s, "discovery", `Discovered ${f.name}!`, now);
    }
  }
  return found;
}

export const totalForms = ALL_FORMS.length;
export const discoveredCount = (j: Journal): number => Object.keys(j.discovered).length;

export function noteEvolution(s: CareState, name: string, from: string, to: string, now: number): void {
  s.journal.stats.evolutions += 1;
  logEntry(s, "evolution", `${name} evolved from ${from} into ${to}!`, now);
}
