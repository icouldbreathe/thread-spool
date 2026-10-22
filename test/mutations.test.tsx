import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { useEditComment } from "@/react/client/hooks/useEditComment";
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
    const { result } = renderHook(
      () =>
        useEditComment({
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
  });
});
