import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { ThreadSpool as Discussion, type ThreadSpoolProps } from "@/index";
import { ThreadSpoolProvider, type ThreadSpoolProviderProps } from "@/react/ThreadSpoolProvider";

// Private source tests can exercise seeded caches and cancellation without
// putting cache injection back into the host interface. The nested provider
// overrides only TanStack context; real config, adapter and session remain.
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
