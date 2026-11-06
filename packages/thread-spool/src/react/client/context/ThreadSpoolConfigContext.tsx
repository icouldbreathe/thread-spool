/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import type { ThreadSpoolConfig } from "@/core/config";

type ResolvedThreadSpoolConfig = Required<ThreadSpoolConfig>;
const ThreadSpoolConfigContext = createContext<ResolvedThreadSpoolConfig | null>(null);

export function ThreadSpoolConfigProvider({
  config,
  children,
}: {
  config?: ThreadSpoolConfig;
  children: ReactNode;
}) {
  const resolvedConfig = useMemo<ResolvedThreadSpoolConfig>(() => {
    const values = { ...THREAD_SPOOL_DEFAULTS, ...config };
    for (const key of Object.keys(
      THREAD_SPOOL_DEFAULTS,
    ) as (keyof typeof THREAD_SPOOL_DEFAULTS)[]) {
      if (values[key] === undefined) Object.assign(values, { [key]: THREAD_SPOOL_DEFAULTS[key] });
    }
    for (const key of [
      "commentsPerPage",
      "replyFetchSize",
      "replyRevealIncrement",
      "replyPreviewSize",
      "maxIndentationDepth",
      "maxReplyDepth",
    ] as const) {
      const value = values[key];
      if (key === "maxReplyDepth" && value === null) continue;
      const minimum =
        key === "commentsPerPage" || key === "replyFetchSize" || key === "replyRevealIncrement"
          ? 1
          : 0;
      if (typeof value !== "number" || !Number.isInteger(value) || value < minimum) {
        throw new Error(`Invalid ThreadSpool configuration: ${key}`);
      }
    }
    return values;
  }, [config]);

  return (
    <ThreadSpoolConfigContext.Provider value={resolvedConfig}>
      {children}
    </ThreadSpoolConfigContext.Provider>
  );
}

export function useThreadSpoolConfig() {
  const config = useContext(ThreadSpoolConfigContext);

  if (!config) {
    throw new Error("useThreadSpoolConfig must be used within a ThreadSpoolProvider");
  }

  return config;
}
