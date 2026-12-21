import type { ReactNode } from "react";
import type { ThreadSpoolAdapter } from "@/core/adapter";
import type { ThreadSpoolConfig } from "@/core/config";
import type { ThreadSpoolSession } from "@/core/session";
import { ThreadSpoolConfigProvider } from "./client/context/ThreadSpoolConfigContext";
import { ThreadSpoolAdapterProvider } from "./client/context/ThreadSpoolAdapterContext";
import { SessionProvider } from "./client/context/SessionContext";
import { QueryProvider } from "./client/context/QueryProvider";

export interface ThreadSpoolProviderProps {
  children?: ReactNode;
  /** Must stay the same object, or the provider throws. Remount with a new `key` to replace it. */
  adapter: ThreadSpoolAdapter;
  /** Omit it for a visitor who is not signed in and has no way to sign in. */
  session?: ThreadSpoolSession;
  config?: ThreadSpoolConfig;
}

export function ThreadSpoolProvider({
  children,
  adapter,
  session,
  config,
}: ThreadSpoolProviderProps) {
  if (!adapter) {
    throw new Error(
      "ThreadSpoolProvider requires an adapter prop conforming to ThreadSpoolAdapter",
    );
  }

  return (
    <ThreadSpoolConfigProvider config={config}>
      <ThreadSpoolAdapterProvider adapter={adapter}>
        <SessionProvider session={session}>
          <QueryProvider>{children}</QueryProvider>
        </SessionProvider>
      </ThreadSpoolAdapterProvider>
    </ThreadSpoolConfigProvider>
  );
}
