import type { ThreadSpoolConfig } from "@icouldbreathe/thread-spool";
import type { FixtureFailure } from "../../fixture/runtime";

/** The fixture setup the connected form stories share as args. */
export type ConnectedFormArgs = {
  viewer: "alice" | "guest";
  allowAnonymous: boolean;
  formHelp?: ThreadSpoolConfig["formHelp"];
  failure?: FixtureFailure;
  writeDelayMs?: number;
};

/** Controls for the shared args: the docgen reads `viewer` as plain text, and `failure` is set by stories. */
export const connectedFormArgTypes = {
  viewer: { control: "radio", options: ["alice", "guest"] },
  failure: { control: false },
} as const;
