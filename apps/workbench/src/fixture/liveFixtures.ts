import { useEffect, useId, useRef } from "react";
import { addons } from "storybook/preview-api";
import type { FixtureRuntime } from "./runtime";
import { panelEvents } from "./panelProtocol";
import type { FixtureCommand, LiveFixtureState } from "./panelProtocol";

// The preview half of the Fixture panel: the mounted fixtures register here and
// the panel's commands reach them through the Storybook channel.

interface Entry {
  label: string;
  runtime: FixtureRuntime;
  reset: (() => void) | undefined;
  off: () => void;
}

const entries = new Map<string, Entry>();
let listening = false;
let scheduled = false;

function state(): LiveFixtureState[] {
  return [...entries].map(([key, { label, runtime, reset }]) => ({
    key,
    label,
    status: runtime.getStatus(),
    canReset: reset !== undefined,
  }));
}

/** Emits once per task, so StrictMode's unregister and register pair sends one message. */
function scheduleEmit() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    addons.getChannel().emit(panelEvents.state, state());
  });
}

function listen() {
  if (listening) return;
  listening = true;
  const channel = addons.getChannel();
  channel.on(panelEvents.request, () => scheduleEmit());
  channel.on(panelEvents.command, (command: FixtureCommand) => {
    const entry = entries.get(command.key);
    if (!entry) return;
    if (command.type === "arm") entry.runtime.armFailure(command.failure);
    else if (command.type === "hold") entry.runtime.setHold(command.hold);
    else entry.reset?.();
  });
}

function register(key: string, entry: Omit<Entry, "off">) {
  listen();
  entries.set(key, { ...entry, off: entry.runtime.subscribe(scheduleEmit) });
  scheduleEmit();
  return () => {
    entries.get(key)?.off();
    entries.delete(key);
    scheduleEmit();
  };
}

/**
 * Shows a mounted fixture in the Fixture panel. Effect replay unregisters and
 * registers again in one commit, and the panel hears the final state only.
 * `reset` is the rebuild the panel's Reset data runs, when the fixture has one.
 */
export function useLiveFixture(label: string, runtime: FixtureRuntime, reset?: () => void) {
  const key = useId();
  const latestReset = useRef(reset);
  useEffect(() => {
    latestReset.current = reset;
  });
  const canReset = reset !== undefined;
  useEffect(
    () =>
      register(key, {
        label,
        runtime,
        reset: canReset ? () => latestReset.current?.() : undefined,
      }),
    [key, label, runtime, canReset],
  );
}
