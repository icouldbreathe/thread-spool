/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from "react";
import type { ThreadSpoolSession } from "@/core/session";

const anonymousSession: ThreadSpoolSession = { sessionKey: null, viewer: null };

const SessionContext = createContext<ThreadSpoolSession | null>(null);

export function SessionProvider({
  session = anonymousSession,
  children,
}: {
  session?: ThreadSpoolSession;
  children: ReactNode;
}) {
  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useThreadSpoolSession(): ThreadSpoolSession {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error("useThreadSpoolSession must be used within a ThreadSpoolProvider");
  }
  return session;
}
