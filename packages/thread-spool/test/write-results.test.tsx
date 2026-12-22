import { QueryClient } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { useCommentMutations } from "@/react/client/hooks/useCommentMutations";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type { CommentCreateDraft, ThreadSpoolAdapter } from "@/core/types";
import { replyOne, rootComment } from "./fixtures/comments";
import { CacheTestProvider } from "./helpers/cache";

const saved = rootComment.comment;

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
  it("gives a create's comment to the submission's callback", async () => {
    const onSuccess = vi.fn();
    const create = vi.fn().mockResolvedValue({ comment: saved });
    const { result } = renderHook(() => useSubmitComment(), { wrapper: wrapperFor({ create }) });

    await act(async () => {
      await result.current.submitCommentAsync(draft, { onSuccess });
    });

    expect(onSuccess).toHaveBeenCalledWith(saved);
  });

  it.each([undefined, null, {}, { id: "old-shape" }])(
    "does not fail a saved create whose result is %j",
    async (created) => {
      const onSuccess = vi.fn();
      const onError = vi.fn();
      const create = vi.fn().mockResolvedValue(created);
      const { result } = renderHook(() => useSubmitComment(), {
        wrapper: wrapperFor({ create }),
      });

      await act(async () => {
        await result.current.submitCommentAsync(draft, { onSuccess, onError });
      });

      expect(onSuccess).toHaveBeenCalledWith(null);
      expect(onError).not.toHaveBeenCalled();
    },
  );

  it("resolves an edit with the comment the update returned", async () => {
    const update = vi.fn().mockResolvedValue({ comment: replyOne.comment });
    const { result } = renderHook(() => useCommentMutations({ commentId: "reply-1" }), {
      wrapper: wrapperFor({ update }),
    });

    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.editCommentAsync({ body: draft.body });
    });

    expect(outcome).toEqual(replyOne.comment);
  });

  it("does not fail a saved edit whose result has no comment", async () => {
    const onEdited = vi.fn();
    const update = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useCommentMutations({ commentId: "reply-1", onEdited }), {
      wrapper: wrapperFor({ update }),
    });

    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.editCommentAsync({ body: draft.body });
    });

    expect(outcome).toBeNull();
    expect(onEdited).not.toHaveBeenCalled();
  });
});
