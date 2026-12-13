import { makeViewer } from "./viewer";
import { vi } from "vitest";
import type { ThreadSpoolAdapter } from "@/core/types";
import { rootComment, replyOne, replyTwo, commentNode, rootResult } from "../fixtures/comments";

export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

export function lifecycleAdapter(
  overrides: Partial<ThreadSpoolAdapter> = {},
  rootReplyCount = 2,
): ThreadSpoolAdapter {
  return {
    getRootComments: vi.fn().mockImplementation(async ({ discussionId, sortBy, page }) =>
      rootResult(
        [
          {
            ...rootComment,
            directReplyCount: rootReplyCount,
            comment: {
              ...rootComment.comment,
              body: {
                source: { value: `${discussionId} ${sortBy} ${page}`, mimeType: "text/plain" },
              },
            },
          },
        ],
        page,
        20,
        rootReplyCount > 0
          ? { items: [commentNode(replyOne)], continuation: "more" }
          : { items: [], continuation: null },
      ),
    ),
    getReplies: vi.fn().mockResolvedValue({
      items: [commentNode(replyOne), commentNode(replyTwo)],
      continuation: null,
    }),
    getViewer: vi.fn().mockResolvedValue(makeViewer({ moderator: true, windowSeconds: 300 })),
    // Comments already in the lists, so a new one can be found on screen.
    create: vi.fn(async ({ draft }) => ({
      comment:
        draft.parentId === null
          ? rootComment.comment
          : { ...replyOne.comment, parentId: draft.parentId },
    })),
    update: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    delete: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}
