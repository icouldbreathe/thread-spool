import type { FixtureFailure, FixtureStatus } from "./runtime.ts";

// Shared by the preview and the manager panel, so it holds only types and constants.

export const panelAddonId = "thread-spool/fixture";
export const panelId = `${panelAddonId}/panel`;
export const panelEvents = {
  /** Preview to panel: every live fixture, sent after each change. */
  state: `${panelAddonId}/state`,
  /** Panel to preview: asks for the state, as a panel that opens late missed it. */
  request: `${panelAddonId}/request`,
  /** Panel to preview: acts on one fixture. */
  command: `${panelAddonId}/command`,
} as const;

export interface LiveFixtureState {
  /** Identifies the fixture; unique even where two stories share an instance id. */
  key: string;
  /** The instance id, such as "default" or "second". */
  label: string;
  status: FixtureStatus;
  /** Whether the fixture can rebuild itself. */
  canReset: boolean;
}

export type FixtureCommand = { key: string } & (
  | { type: "arm"; failure: FixtureFailure | null }
  | { type: "hold"; hold: boolean }
  | { type: "reset" }
);
