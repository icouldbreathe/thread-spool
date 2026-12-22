import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, vi } from "vitest";

configure({ asyncUtilTimeout: 3000 });

afterEach(() => {
  cleanup();

  // Node-environment test files (e.g. test/internals/ssr.test.tsx) have no
  // browser storage; only clear when the global exists.
  if (typeof localStorage !== "undefined") {
    localStorage.clear();
  }

  vi.clearAllMocks();
});
