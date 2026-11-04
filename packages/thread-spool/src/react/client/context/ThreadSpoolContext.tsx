/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import type { ThreadSpoolAdapter } from "@/core/adapter";
import type { ThreadSpoolConfig } from "@/core/config";
import type { ThreadSpoolViewer } from "@/core/session";
import { ThreadSpoolAdapterProvider } from "./ThreadSpoolAdapterContext";
import { SessionProvider } from "./SessionContext";
import { QueryProvider } from "./QueryProvider";

type ResolvedThreadSpoolConfig = Required<ThreadSpoolConfig>;

const ThreadSpoolConfigContext = createContext<ResolvedThreadSpoolConfig | null>(null);

export interface ThreadSpoolProviderProps {
  children?: ReactNode;
  /** Exact adapter instance for this provider lifetime. Remount with a new key to replace it. */
  adapter: ThreadSpoolAdapter;
  /** Changes whenever the host session changes; used to refresh session-scoped state. */
  sessionKey: string | null;
  /** The signed-in viewer, or null for an anonymous visitor. */
  viewer?: ThreadSpoolViewer | null;
  /** Invoked when the visitor requests to sign in. The host owns the auth flow. */
  onSignIn?: () => void | Promise<void>;
  /** Invoked when the visitor requests to sign out. The host owns the auth flow. */
  onSignOut?: () => void | Promise<void>;
  config?: ThreadSpoolConfig;
}

export function ThreadSpoolProvider({
  children,
  adapter,
  sessionKey,
  viewer = null,
  onSignIn,
  onSignOut,
  config,
}: ThreadSpoolProviderProps) {
  if (!adapter) {
    throw new Error(
      "ThreadSpoolProvider requires an adapter prop conforming to ThreadSpoolAdapter",
    );
  }

  const resolvedConfig = useMemo<ResolvedThreadSpoolConfig>(() => {
    const values = { allowAnonymous: true, ...THREAD_SPOOL_DEFAULTS, ...config };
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

  const session = useMemo(
    () => ({ sessionKey, viewer, onSignIn, onSignOut }),
    [sessionKey, viewer, onSignIn, onSignOut],
  );

  return (
    <ThreadSpoolConfigContext.Provider value={resolvedConfig}>
      <ThreadSpoolAdapterProvider adapter={adapter}>
        <SessionProvider session={session}>
          <QueryProvider>{children}</QueryProvider>
        </SessionProvider>
      </ThreadSpoolAdapterProvider>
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
