import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { ThreadSpool as Discussion, type ThreadSpoolProps } from "@/index";
import {
  ThreadSpoolProvider,
  type ThreadSpoolProviderProps,
} from "@/react/client/context/ThreadSpoolContext";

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
  sessionKey = null,
  viewer,
  onSignIn,
  onSignOut,
  config,
  ...props
}: ThreadSpoolProps & { queryClient: QueryClient }) {
  if (!adapter) throw new Error("CachedDiscussion requires an adapter");
  return (
    <CacheTestProvider
      adapter={adapter}
      sessionKey={sessionKey}
      viewer={viewer}
      onSignIn={onSignIn}
      onSignOut={onSignOut}
      config={config}
      queryClient={queryClient}
    >
      <Discussion {...props} />
    </CacheTestProvider>
  );
}
