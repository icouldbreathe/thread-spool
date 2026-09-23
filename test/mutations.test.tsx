import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { useEditComment } from "@/react/client/hooks/useEditComment";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import { rootComment } from "./fixtures/comments";

const { post, put, del } = vi.hoisted(() => ({
  post: vi.fn(),
  put: vi.fn(),
  del: vi.fn(),
}));

vi.mock("@/react/client/hooks/useApiClient", () => ({
  useApiClient: () => ({ post, put, del }),
}));

function createWrapper() {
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
          {children}
        </QueryClientProvider>
      );
    },
  };
}

describe("comment mutations", () => {
  it("posts a root comment and invalidates every root page for the post", async () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    post.mockResolvedValue({ comment: rootComment });
    const { queryClient, Wrapper } = createWrapper();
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

    expect(post).toHaveBeenCalledWith("/api/comments", {
      post_slug: "post-1",
      content_markdown: "New root comment",
      display_name: "Guest",
      parent_id: null,
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
    consoleLog.mockRestore();
  });

  it("refreshes a reply and its parent roots after deleting a reply", async () => {
    del.mockResolvedValue({});
    const { queryClient, Wrapper } = createWrapper();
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

    await waitFor(() => expect(del).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ["comments", "post-1"],
      })
    );

    expect(del).toHaveBeenCalledWith("/api/comments", { id: "reply-1" });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["replies", "post-1", "root-1"],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
  });
});
