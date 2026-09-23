import { act, render, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ReplyBatcherProvider,
  useReplyBatcher,
} from "@/react/client/context/ReplyBatcherContext";
import { replyOne, replyTwo } from "./fixtures/comments";

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/react/client/hooks/useApiClient", () => ({
  useApiClient: () => ({ get }),
}));

function LoadReplies({
  onLoaded,
}: {
  onLoaded: (pages: Awaited<ReturnType<ReturnType<typeof useReplyBatcher>["loadReplies"]>>[]) => void;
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
    get.mockResolvedValue({
      comments: [replyOne, replyTwo],
      total_pages: 1,
    });
    const onLoaded = vi.fn();

    render(
      <ReplyBatcherProvider postId="post-1">
        <LoadReplies onLoaded={onLoaded} />
      </ReplyBatcherProvider>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });

    vi.useRealTimers();
    await waitFor(() => expect(onLoaded).toHaveBeenCalledOnce());
    expect(get).toHaveBeenCalledOnce();
    expect(get.mock.calls[0]?.[0]).toContain("parent_ids=root-1%2Croot-2");
    expect(onLoaded).toHaveBeenCalledWith([
      {
        comments: [
          expect.objectContaining({ id: "reply-1" }),
        ],
        total_pages: 2,
      },
      { comments: [], total_pages: 0 },
    ]);
  });
});
