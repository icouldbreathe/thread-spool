import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { useCommentMutations } from "@/react/client/hooks/useCommentMutations";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type { CommentCreateDraft, ThreadSpoolAdapter } from "@/core/types";
import { rootComment } from "./fixtures/comments";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn(),
    list: vi.fn(),
    listFirstRepliesBatch: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

function createWrapper(adapter: ThreadSpoolAdapter) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return {
    queryClient,
    Wrapper({ children }: { children: ReactNode }) {
      return (
        <ThreadSpoolProvider
          adapter={adapter}
          sessionKey={null}
          config={{ allowAnonymous: true }}
          queryClient={queryClient}
        >
          {children}
        </ThreadSpoolProvider>
      );
    },
  };
}

describe("comment mutations", () => {
  it("posts a root comment and invalidates every root page for the post", async () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    const adapter = createFakeAdapter({ create: vi.fn().mockResolvedValue(rootComment) });
    const { queryClient, Wrapper } = createWrapper(adapter);
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    queryClient.setQueryData(["comments", "post-1", "newest", 1, 10], { comments: [rootComment] });
    queryClient.setQueryData(["comments", "post-1", "oldest", 2, 10], { comments: [rootComment] });
    queryClient.setQueryData(["replies", "post-1", "root-1"], { pages: [] });
    queryClient.setQueryData(["replies", "post-1", "other-parent"], { pages: [] });
    queryClient.setQueryData(["comments", "other-post", "newest", 1, 10], { comments: [] });
    const { result } = renderHook(() => useSubmitComment("post-1"), {
      wrapper: Wrapper,
    });

    const draft: CommentCreateDraft = {
      parentId: null,
      author: { type: "guest", displayName: "Guest" },
      body: {
        source: {
          value: "New root comment",
          mimeType: "text/markdown",
        },
      },
    };

    act(() => {
      result.current.submitComment({ draft });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(adapter.create).toHaveBeenCalledWith({
      discussionId: "post-1",
      draft,
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
    expect(queryClient.getQueryState(["comments", "post-1", "newest", 1, 10])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["comments", "post-1", "oldest", 2, 10])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["replies", "post-1", "root-1"])?.isInvalidated).toBe(false);
    expect(queryClient.getQueryState(["comments", "other-post", "newest", 1, 10])?.isInvalidated).toBe(false);
    consoleLog.mockRestore();
  });

  it("clears the discussion draft on a successful post", async () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    const adapter = createFakeAdapter({
      create: vi.fn().mockResolvedValue(rootComment),
    });
    const { Wrapper } = createWrapper(adapter);

    const draftKey = "thread-spool:draft:post-1";
    const otherKey = "thread-spool:draft:other-post";
    localStorage.setItem(
      draftKey,
      JSON.stringify({ input: "Draft text", displayName: "Guest" })
    );
    localStorage.setItem(
      otherKey,
      JSON.stringify({ input: "Other draft", displayName: "Guest" })
    );

    const { result } = renderHook(() => useSubmitComment("post-1"), {
      wrapper: Wrapper,
    });

    const draft: CommentCreateDraft = {
      parentId: null,
      author: { type: "guest", displayName: "Guest" },
      body: {
        source: {
          value: "New root comment",
          mimeType: "text/markdown",
        },
      },
    };

    act(() => {
      result.current.submitComment({ draft });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(localStorage.getItem(draftKey)).toBeNull();
    expect(localStorage.getItem(otherKey)).not.toBeNull();
    consoleLog.mockRestore();
  });

  it("refreshes a reply and its parent roots after deleting a reply", async () => {
    const adapter = createFakeAdapter({ delete: vi.fn().mockResolvedValue(undefined) });
    const { queryClient, Wrapper } = createWrapper(adapter);
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    queryClient.setQueryData(["comments", "post-1", "newest", 1, 10], { comments: [rootComment] });
    queryClient.setQueryData(["comments", "post-1", "oldest", 2, 10], { comments: [rootComment] });
    queryClient.setQueryData(["replies", "post-1", "root-1"], { pages: [] });
    queryClient.setQueryData(["replies", "post-1", "other-parent"], { pages: [] });
    queryClient.setQueryData(["comments", "other-post", "newest", 1, 10], { comments: [] });
    const { result } = renderHook(
      () =>
        useCommentMutations({
          commentId: "reply-1",
          discussionId: "post-1",
          parentId: "root-1",
        }),
      { wrapper: Wrapper }
    );

    act(() => {
      result.current.deleteComment();
    });

    await waitFor(() => expect(adapter.delete).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ["comments", "post-1"],
      })
    );

    expect(adapter.delete).toHaveBeenCalledWith({ commentId: "reply-1" });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["replies", "post-1", "root-1"],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
    expect(queryClient.getQueryState(["comments", "post-1", "newest", 1, 10])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["comments", "post-1", "oldest", 2, 10])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["replies", "post-1", "root-1"])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["replies", "post-1", "other-parent"])?.isInvalidated).toBe(false);
    expect(queryClient.getQueryState(["comments", "other-post", "newest", 1, 10])?.isInvalidated).toBe(false);
  });
});
