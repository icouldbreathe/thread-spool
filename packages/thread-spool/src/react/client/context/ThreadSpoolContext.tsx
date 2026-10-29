/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import type {
  ThreadSpoolAdapter,
  ThreadSpoolConfig,
  ThreadSpoolViewer,
} from "@/core/types";
import { ThreadSpoolAdapterProvider } from "./ThreadSpoolAdapterContext";
import { SessionProvider } from "./SessionContext";
import { QueryProvider } from "./QueryProvider";

type ResolvedThreadSpoolConfig = Required<ThreadSpoolConfig>;

const ThreadSpoolConfigContext = createContext<ResolvedThreadSpoolConfig | null>(
  null
);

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
      "ThreadSpoolProvider requires an adapter prop conforming to ThreadSpoolAdapter"
    );
  }

  const resolvedConfig = useMemo<ResolvedThreadSpoolConfig>(
    () => ({
      allowAnonymous: true,
      ...THREAD_SPOOL_DEFAULTS,
      ...config,
      commentsStaleTimeMs:
        config?.commentsStaleTimeMs ?? THREAD_SPOOL_DEFAULTS.commentsStaleTimeMs,
      inputMimeType:
        config?.inputMimeType ?? THREAD_SPOOL_DEFAULTS.inputMimeType,
    }),
    [config]
  );

  const session = useMemo(
    () => ({ sessionKey, viewer, onSignIn, onSignOut }),
    [sessionKey, viewer, onSignIn, onSignOut]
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
    throw new Error(
      "useThreadSpoolConfig must be used within a ThreadSpoolProvider"
    );
  }

  return config;
}
