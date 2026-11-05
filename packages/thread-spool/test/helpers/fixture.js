import { afterEach } from "vitest";
import { createFixtureRuntime } from "../../../../apps/workbench/src/fixture/runtime.ts";

const runtimes = new Set();
afterEach(() => {
  for (const runtime of runtimes) runtime.dispose();
  runtimes.clear();
});

export function createTestFixture(options = {}) {
  const runtime = createFixtureRuntime({ delayMs: 0, ...options });
  runtimes.add(runtime);
  return runtime;
}

export function fixtureReads(runtime, operation) {
  return runtime
    .getSnapshot()
    .requests.filter((entry) => entry.operation === operation)
    .map((entry) => entry.args);
}
