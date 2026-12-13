import { QueryClient } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readSavedComment } from "@/core/savedComment";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { useCommentMutations } from "@/react/client/hooks/useCommentMutations";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type { CommentCreateDraft, ThreadSpoolAdapter } from "@/core/types";
import { replyOne, rootComment } from "./fixtures/comments";
import { CacheTestProvider } from "./helpers/cache";

const saved = rootComment.comment;
const draft: CommentCreateDraft = {
  parentId: null,
  author: { type: "guest", displayName: "Guest" },
  body: { source: { value: "New comment", mimeType: "text/markdown" } },
};

afterEach(() => vi.restoreAllMocks());

function wrapperFor(overrides: Partial<ThreadSpoolAdapter>) {
  const adapter: ThreadSpoolAdapter = {
    getViewerCommentPolicy: vi.fn(),
    getRootComments: vi.fn(),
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
        session={{ sessionKey: null, viewer: null }}
        config={{ allowAnonymous: true }}
        queryClient={queryClient}
      >
        <DiscussionProvider value={{ discussionId: "post-1" }}>{children}</DiscussionProvider>
      </CacheTestProvider>
    );
  };
}

describe("reading a write result", () => {
  it("takes the comment and its ID from a valid result", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(readSavedComment("create", { comment: saved })).toEqual({
      id: saved.id,
      comment: saved,
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("keeps a readable ID from a malformed comment, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(readSavedComment("update", { comment: { id: "reply-9" } })).toEqual({
      id: "reply-9",
      comment: null,
    });
    expect(warn).toHaveBeenCalledOnce();
  });

  it.each([undefined, null, {}, { id: "old-shape" }, { comment: null }, { comment: { id: "" } }])(
    "returns nothing from %j without throwing",
    (result) => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(readSavedComment("create", result)).toEqual({ id: null, comment: null });
    },
  );
});

describe("write results in the mutation hooks", () => {
  it("gives a create's comment to the submission's callback", async () => {
    const onSuccess = vi.fn();
    const create = vi.fn().mockResolvedValue({ comment: saved });
    const { result } = renderHook(() => useSubmitComment(), { wrapper: wrapperFor({ create }) });

    await act(async () => {
      await result.current.submitCommentAsync(draft, { onSuccess });
    });

    expect(onSuccess).toHaveBeenCalledWith({ id: saved.id, comment: saved });
  });

  it("does not fail a saved create whose result is malformed", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const create = vi.fn().mockResolvedValue({ id: "old-shape" });
    const { result } = renderHook(() => useSubmitComment(), { wrapper: wrapperFor({ create }) });

    await act(async () => {
      await result.current.submitCommentAsync(draft, { onSuccess, onError });
    });

    expect(onSuccess).toHaveBeenCalledWith({ id: null, comment: null });
    expect(onError).not.toHaveBeenCalled();
  });

  it("resolves an edit with the comment the update returned", async () => {
    const update = vi.fn().mockResolvedValue({ comment: replyOne.comment });
    const { result } = renderHook(() => useCommentMutations({ commentId: "reply-1" }), {
      wrapper: wrapperFor({ update }),
    });

    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.editCommentAsync({ body: draft.body });
    });

    expect(outcome).toEqual({ id: replyOne.comment.id, comment: replyOne.comment });
  });
});
