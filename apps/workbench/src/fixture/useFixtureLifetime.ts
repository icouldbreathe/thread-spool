import { useEffect, useRef } from "react";
import type { FixtureRuntime } from "./runtime";

/** Dispose the instance after a real unmount, allowing StrictMode effect replay. */
export function useFixtureLifetime(runtime: FixtureRuntime) {
  const lease = useRef({ attachments: 0 });
  useEffect(() => {
    const lifetime = lease.current;
    lifetime.attachments++;

    return () => {
      lifetime.attachments--;
      // StrictMode attaches again at once, so a microtask later a count of zero means a real
      // unmount.
      queueMicrotask(() => {
        if (lifetime.attachments === 0) runtime.dispose();
      });
    };
  }, [runtime]);
}
