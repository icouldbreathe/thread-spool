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
      // Effect replay reattaches synchronously. A real unmount disposes before
      // timers can complete old operations or deliver events to the observer.
      queueMicrotask(() => {
        if (lifetime.attachments === 0) runtime.dispose();
      });
    };
  }, [runtime]);
}
