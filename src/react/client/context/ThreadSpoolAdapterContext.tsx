/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from "react";
import type { ThreadSpoolAdapter } from "@/core/types";

const ThreadSpoolAdapterContext = createContext<ThreadSpoolAdapter | null>(null);

export function ThreadSpoolAdapterProvider({
  adapter,
  children,
}: {
  adapter: ThreadSpoolAdapter;
  children: ReactNode;
}) {
  return (
    <ThreadSpoolAdapterContext.Provider value={adapter}>
      {children}
    </ThreadSpoolAdapterContext.Provider>
  );
}

export function useThreadSpoolAdapter(): ThreadSpoolAdapter {
  const adapter = useContext(ThreadSpoolAdapterContext);
  if (!adapter) {
    throw new Error(
      "useThreadSpoolAdapter must be used within a ThreadSpoolProvider"
    );
  }
  return adapter;
}

// Backwards-compatible aliases for transitional support
