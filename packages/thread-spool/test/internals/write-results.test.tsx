import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { useCommentMutations } from "@/react/client/hooks/useCommentMutations";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type { CommentCreateDraft, ThreadSpoolAdapter } from "@/core/types";
import { CacheTestProvider } from "../helpers/cache";

const draft: CommentCreateDraft = {
  parentId: null,
  guestName: "Guest",
  body: { source: { value: "New comment", mimeType: "text/markdown" } },
};

afterEach(() => vi.restoreAllMocks());

function wrapperFor(overrides: Partial<ThreadSpoolAdapter>) {
  const adapter: ThreadSpoolAdapter = {
    getViewer: vi.fn(),
    getRoots: vi.fn(),
    getReplies: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <CacheTestProvider
        adapter={adapter}
        session={{ sessionKey: null, user: null }}
        config={{ allowAnonymous: true }}
        queryClient={queryClient}
      >
        <DiscussionProvider value={{ discussionId: "post-1" }}>{children}</DiscussionProvider>
      </CacheTestProvider>
    );
  };
}

describe("write results in the mutation hooks", () => {
  it.each([undefined, null, {}, { id: "old-shape" }])(
    "does not fail a saved create whose result is %j",
    async (created) => {
      const onSuccess = vi.fn();
      const onError = vi.fn();
      const create = vi.fn().mockResolvedValue(created);
      const { result } = renderHook(() => useSubmitComment(), {
        wrapper: wrapperFor({ create }),
      });

      act(() => result.current.submitComment(draft, { onSuccess, onError }));

      await waitFor(() => expect(onSuccess).toHaveBeenCalledExactlyOnceWith(null));
      expect(onError).not.toHaveBeenCalled();
    },
  );

  it("does not fail a saved edit whose result has no comment", async () => {
    const onEdited = vi.fn();
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const update = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(
      () => useCommentMutations({ commentId: "reply-1", onEdited, onSuccess, onError }),
      { wrapper: wrapperFor({ update }) },
    );

    act(() => result.current.editComment({ body: draft.body }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(onError).not.toHaveBeenCalled();
    expect(onEdited).not.toHaveBeenCalled();
  });
});
