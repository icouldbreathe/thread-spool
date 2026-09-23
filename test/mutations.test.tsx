import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CommentApiProvider } from "@/react/client/context/CommentApiContext";
import { useEditComment } from "@/react/client/hooks/useEditComment";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type { CommentApi } from "@/core/types";
import { rootComment } from "./fixtures/comments";

function createFakeApi(overrides: Partial<CommentApi> = {}): CommentApi {
  return {
    list: vi.fn(),
    listFirstRepliesBatch: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

function createWrapper(api: CommentApi) {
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
        <QueryClientProvider client={queryClient}>
          <CommentApiProvider api={api}>{children}</CommentApiProvider>
        </QueryClientProvider>
      );
    },
  };
}

describe("comment mutations", () => {
  it("posts a root comment and invalidates every root page for the post", async () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    const api = createFakeApi({ create: vi.fn().mockResolvedValue(rootComment) });
    const { queryClient, Wrapper } = createWrapper(api);
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(() => useSubmitComment("post-1"), {
      wrapper: Wrapper,
    });

    act(() => {
      result.current.submitComment({
        input: " New root comment ",
        displayName: "Guest",
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.create).toHaveBeenCalledWith({
      postId: "post-1",
      markdown: "New root comment",
      displayName: "Guest",
      parentId: null,
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
    consoleLog.mockRestore();
  });

  it("refreshes a reply and its parent roots after deleting a reply", async () => {
    const api = createFakeApi({ delete: vi.fn().mockResolvedValue(undefined) });
    const { queryClient, Wrapper } = createWrapper(api);
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    const { result } = renderHook(
      () =>
        useEditComment({
          commentId: "reply-1",
          postId: "post-1",
          parentId: "root-1",
        }),
      { wrapper: Wrapper }
    );

    act(() => {
      result.current.deleteComment();
    });

    await waitFor(() => expect(api.delete).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ["comments", "post-1"],
      })
    );

    expect(api.delete).toHaveBeenCalledWith({ commentId: "reply-1" });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["replies", "post-1", "root-1"],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
  });
});
