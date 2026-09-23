import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useState } from "react";
import { AppError } from "@/core/errors";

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
            staleTime: 30 * 1000, // 30 seconds
            refetchOnWindowFocus: false,
            // Smart retry based on error type
            retry: (failureCount, error) => {
              // Don't retry non-retryable errors (validation, auth)
              if (error instanceof AppError) {
                if (!error.retryable) return false;
                // Fail fast on offline errors
                if (error.code === "OFFLINE") return false;
              }

              // Retry network errors up to 2 times
              return failureCount < 2;
            },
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
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  );
}
