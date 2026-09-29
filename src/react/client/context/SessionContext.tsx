/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from "react";
import type { ThreadSpoolViewer } from "@/core/types";

export interface ThreadSpoolSession {
  /** Changes whenever the host session changes (sign-in, sign-out, refresh). */
  sessionKey: string | null;
  /** The signed-in viewer, or null for an anonymous visitor. */
  viewer: ThreadSpoolViewer | null;
  /** Invoked when the visitor requests to sign in. The host owns the auth flow. */
  onSignIn?: () => void | Promise<void>;
  /** Invoked when the visitor requests to sign out. The host owns the auth flow. */
  onSignOut?: () => void | Promise<void>;
}

const SessionContext = createContext<ThreadSpoolSession | null>(null);

export function SessionProvider({
  session,
  children,
}: {
  session: ThreadSpoolSession;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={session}>
      {children}
    </SessionContext.Provider>
  );
}

export function useThreadSpoolSession(): ThreadSpoolSession {
  const session = useContext(SessionContext);
  if (!session) {
    throw new Error(
      "useThreadSpoolSession must be used within a ThreadSpoolProvider"
    );
  }
  return session;
}
