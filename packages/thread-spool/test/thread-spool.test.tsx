import { QueryClient } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, ThreadSpoolProvider } from "@/index";
import { NetworkError } from "@/core/errors";
import type { ThreadSpoolAdapter } from "@/core/types";

import { rootComment } from "./fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn().mockResolvedValue({
      identity: null,
      canModerate: false,
      editWindowSeconds: 900,
    }),
    list: vi.fn().mockResolvedValue({
      comments: [rootComment],
      page: 1,
      totalPages: 1,
    }),
    listFirstRepliesBatch: vi.fn().mockResolvedValue({}),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

describe("ThreadSpool component", () => {
  it("renders with self-contained convenience overload (adapter prop)", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpool
        adapter={adapter}
        sessionKey="test-session"
        discussionId="test-discussion"
      />
    );

    // Initial render shows comments header and loading/mounted UI
    expect(screen.getByText("Comments")).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        })
      );
    });

    // Content renders once the root page resolves, and the gate hook
    // shares CommentList's query, so the root page fetches exactly once.
    await waitFor(() => {
      expect(screen.getByText("Root comment")).toBeInTheDocument();
    });
    expect(adapter.list).toHaveBeenCalledTimes(1);
  });

  it("renders when wrapped in an external ThreadSpoolProvider", async () => {
    const adapter = createFakeAdapter();

    render(
      <ThreadSpoolProvider
        adapter={adapter}
        sessionKey="test-session"
        config={{ allowAnonymous: true }}
      >
        <ThreadSpool discussionId="test-discussion" />
      </ThreadSpoolProvider>
    );

    expect(screen.getByText("Comments")).toBeInTheDocument();

    await waitFor(() => {
      expect(adapter.getViewerCommentPolicy).toHaveBeenCalled();
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "test-discussion",
          page: 1,
        })
      );
    });
  });

  it("refetches the affected query families on error-boundary retry", async () => {
    const list = vi
      .fn()
      .mockRejectedValueOnce(new NetworkError())
      .mockResolvedValue({
        comments: [rootComment],
        page: 1,
        totalPages: 1,
      });
    const adapter = createFakeAdapter({ list });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const refetchQueries = vi.spyOn(queryClient, "refetchQueries");

    render(
      <ThreadSpool
        adapter={adapter}
        sessionKey="test-session"
        discussionId="test-discussion"
        queryClient={queryClient}
      />
    );

    // A NetworkError on the root query reaches the boundary.
    await waitFor(() => {
      expect(screen.getByText("Try again")).toBeInTheDocument();
    });

    act(() => {
      screen.getByText("Try again").click();
    });

    // The reset refetches the discussion's query families instead of
    // reloading the page.
    expect(refetchQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "test-discussion"],
    });
    expect(refetchQueries).toHaveBeenCalledWith({
      queryKey: ["replies", "test-discussion"],
    });
    expect(refetchQueries).toHaveBeenCalledWith({
      queryKey: ["viewerPolicy", "test-session"],
    });

    // A single click recovers transient failures: the refetch starts on
    // reset, and the remounted content subscribes to the in-flight fetch.
    await waitFor(() => {
      expect(screen.getByText("Root comment")).toBeInTheDocument();
    });
    expect(list).toHaveBeenCalledTimes(2);
  });

  it("re-catches a persistent failure on retry (accepted limitation)", async () => {
    const list = vi.fn().mockRejectedValue(new NetworkError());
    const adapter = createFakeAdapter({ list });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <ThreadSpool
        adapter={adapter}
        sessionKey="test-session"
        discussionId="test-discussion"
        queryClient={queryClient}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Try again")).toBeInTheDocument();
    });

    act(() => {
      screen.getByText("Try again").click();
    });

    // The retry refetches and the boundary re-catches the re-thrown error
    // (the brief's accepted limitation: "a genuine code bug re-throws on
    // retry and the boundary re-catches"); the thread content never renders
    // for a persistent failure.
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Root comment")).toBeNull();
  });
});
