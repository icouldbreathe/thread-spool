import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { OperationError } from "@/core/errors";
import { COMMENTS_STALE_TIME_MS } from "../queries";

export function QueryProvider({
  children,
  queryClient: externalQueryClient,
}: {
  children: React.ReactNode;
  /** Reuse an existing TanStack Query client instead of the package-managed default. */
  queryClient?: QueryClient;
}) {
  const [defaultQueryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: COMMENTS_STALE_TIME_MS,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) =>
              error instanceof OperationError &&
              error.kind === "unavailable" &&
              failureCount < 2,
            retryDelay: attemptIndex => {
              // Exponential backoff: 1s, 2s, 4s
              return Math.min(1000 * 2 ** attemptIndex, 30000);
            },
          },
          mutations: {
            // Mutations typically shouldn't auto-retry
            // Users can manually retry via UI
            retry: false,
          },
        },
      })
  );

  const queryClient = externalQueryClient ?? defaultQueryClient;

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
