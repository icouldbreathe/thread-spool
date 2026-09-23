import { createContext, useContext, useMemo, type ReactNode } from "react";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import type { ThreadSpoolConfig } from "@/core/types";

type ResolvedThreadSpoolConfig = Required<ThreadSpoolConfig>;

const ThreadSpoolContext = createContext<ResolvedThreadSpoolConfig | null>(
  null
);

interface ThreadSpoolProviderProps {
  children: ReactNode;
  config: ThreadSpoolConfig;
}

export function ThreadSpoolProvider({
  children,
  config,
}: ThreadSpoolProviderProps) {
  const resolvedConfig = useMemo<ResolvedThreadSpoolConfig>(
    () => ({
      ...THREAD_SPOOL_DEFAULTS,
      ...config,
      adminUsernames:
        config.adminUsernames ?? THREAD_SPOOL_DEFAULTS.adminUsernames,
    }),
    [config]
  );

  return (
    <ThreadSpoolContext.Provider value={resolvedConfig}>
      {children}
    </ThreadSpoolContext.Provider>
  );
}

export function useThreadSpoolConfig() {
  const config = useContext(ThreadSpoolContext);

  if (!config) {
    throw new Error(
      "useThreadSpoolConfig must be used within a ThreadSpoolProvider"
    );
  }

  return config;
}
