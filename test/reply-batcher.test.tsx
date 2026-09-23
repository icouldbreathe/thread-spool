import { act, render, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { CommentApiProvider } from "@/react/client/context/CommentApiContext";
import {
  ReplyBatcherProvider,
  useReplyBatcher,
} from "@/react/client/context/ReplyBatcherContext";
import type { CommentApi } from "@/core/types";
import { replyOne, replyTwo } from "./fixtures/comments";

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

function LoadReplies({
  onLoaded,
}: {
  onLoaded: (
    pages: Awaited<ReturnType<ReturnType<typeof useReplyBatcher>["loadReplies"]>>[]
  ) => void;
}) {
  const { loadReplies } = useReplyBatcher();

  useEffect(() => {
    void Promise.all([
      loadReplies("root-1", 1, 2),
      loadReplies("root-2", 1, 0),
    ]).then(onLoaded);
  }, [loadReplies, onLoaded]);

  return null;
}

describe("ReplyBatcherProvider", () => {
  it("coalesces same-window first reply pages into one request", async () => {
    vi.useFakeTimers();
    const api = createFakeApi({
      listFirstRepliesBatch: vi.fn().mockResolvedValue({
        "root-1": { comments: [replyOne, replyTwo], totalPages: 1 },
      }),
    });
    const onLoaded = vi.fn();

    render(
      <CommentApiProvider api={api}>
        <ReplyBatcherProvider postId="post-1">
          <LoadReplies onLoaded={onLoaded} />
        </ReplyBatcherProvider>
      </CommentApiProvider>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });

    vi.useRealTimers();
    await waitFor(() => expect(onLoaded).toHaveBeenCalledOnce());
    expect(api.listFirstRepliesBatch).toHaveBeenCalledOnce();
    expect(api.listFirstRepliesBatch).toHaveBeenCalledWith({
      postId: "post-1",
      parentIds: ["root-1", "root-2"],
      limit: 1,
    });
    expect(onLoaded).toHaveBeenCalledWith([
      {
        comments: [expect.objectContaining({ id: "reply-1" })],
        totalPages: 2,
      },
      { comments: [], totalPages: 0 },
    ]);
  });
});
