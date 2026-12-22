import { createStarterRoster, type Daemon } from "../creatures/daemon";
import { createStarterInventory, type Inventory } from "./food";

/** Everything the care loop mutates. Owned by the game, never by React or Phaser objects. */
export interface CareState {
  daemons: Daemon[];
  inventory: Inventory;
  /** epoch ms up to which the needs have been simulated */
  lastSimulatedAt: number;
}

export function createCareState(now = Date.now()): CareState {
  return { daemons: createStarterRoster(), inventory: createStarterInventory(), lastSimulatedAt: now };
}
