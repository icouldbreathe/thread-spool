import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, it } from "vitest";
import { SessionProvider } from "@/react/client/context/SessionContext";
import { threadSpoolKeys } from "@/react/client/queries";
import { useDiscussionReset } from "@/react/client/hooks/useDiscussionReset";

it("recovers an explicit discussion and its current viewer without a discussion interaction provider", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  const rootKey = (discussionId: string) =>
    threadSpoolKeys.rootPage({
      discussionId,
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    });

  const keys = {
    roots: rootKey("A"),
    replies: threadSpoolKeys.replyPages("A", "parent", 15),
    otherRoots: rootKey("B"),
    viewer: threadSpoolKeys.viewer("current-session", "A"),
    otherSession: threadSpoolKeys.viewer("other-session", "A"),
    otherDiscussion: threadSpoolKeys.viewer("current-session", "B"),
  };

  try {
    for (const queryKey of Object.values(keys)) {
      let value = 0;
      await client.fetchQuery({ queryKey, queryFn: async () => ++value });
    }

    const { result } = renderHook(() => useDiscussionReset("A"), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <SessionProvider session={{ sessionKey: "current-session", user: null }}>
          <QueryClientProvider client={client}>{children}</QueryClientProvider>
        </SessionProvider>
      ),
    });

    act(() => result.current());

    await waitFor(() => {
      expect(client.getQueryData(keys.roots)).toBe(2);
      expect(client.getQueryData(keys.replies)).toBe(2);
      expect(client.getQueryData(keys.viewer)).toBe(2);
    });

    expect(client.getQueryData(keys.otherRoots)).toBe(1);
    expect(client.getQueryData(keys.otherSession)).toBe(1);
    expect(client.getQueryData(keys.otherDiscussion)).toBe(1);
  } finally {
    client.clear();
  }
});
