import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { SessionProvider } from "@/react/client/context/SessionContext";
import { useDiscussionReset } from "@/react/client/hooks/useDiscussionReset";

it("recovers an explicit discussion and current policy without an action provider", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const keys = [
    ["comments", "A", "roots"],
    ["comments", "A", "replies", "parent"],
    ["comments", "B", "roots"],
    ["viewerPolicy", "current-session"],
    ["viewerPolicy", "other-session"],
  ];
  try {
    for (const queryKey of keys) {
      let value = 0;
      await client.fetchQuery({ queryKey, queryFn: async () => ++value });
    }
    const { result } = renderHook(() => useDiscussionReset("A"), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <SessionProvider session={{ sessionKey: "current-session", viewer: null }}>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </SessionProvider>
      ),
    });
    act(() => result.current());
    await waitFor(() => {
      expect(client.getQueryData(["comments", "A", "roots"])).toBe(2);
      expect(client.getQueryData(["comments", "A", "replies", "parent"])).toBe(2);
      expect(client.getQueryData(["viewerPolicy", "current-session"])).toBe(2);
    });
    expect(client.getQueryData(["comments", "B", "roots"])).toBe(1);
    expect(client.getQueryData(["viewerPolicy", "other-session"])).toBe(1);
  } finally {
    client.clear();
  }
});
