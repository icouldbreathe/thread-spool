import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { ThreadSpool as Discussion, type ThreadSpoolProps } from "@/index";
import { ThreadSpoolProvider, type ThreadSpoolProviderProps } from "@/react/ThreadSpoolProvider";

// Lets a test seed or inspect the cache, which the public provider has no prop for. Only the
// query client is replaced; the config, adapter and session are the provider's own.
export function CacheTestProvider({
  queryClient,
  children,
  ...props
}: ThreadSpoolProviderProps & { queryClient: QueryClient }) {
  return (
    <ThreadSpoolProvider {...props}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThreadSpoolProvider>
  );
}

export function CachedDiscussion({
  queryClient,
  adapter,
  session,
  config,
  ...props
}: ThreadSpoolProps & { queryClient: QueryClient }) {
  if (!adapter) throw new Error("CachedDiscussion requires an adapter");

  return (
    <CacheTestProvider
      adapter={adapter}
      session={session}
      config={config}
      queryClient={queryClient}
    >
      <Discussion {...props} />
    </CacheTestProvider>
  );
}
