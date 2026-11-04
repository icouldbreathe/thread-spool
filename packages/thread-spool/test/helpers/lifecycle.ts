import { vi } from "vitest";
import type { CommentPage, ThreadSpoolAdapter } from "@/core/types";
import { rootComment, replyOne, replyTwo } from "../fixtures/comments";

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
    list: vi.fn().mockImplementation(
      async ({ discussionId, parentId, sortBy, page }): Promise<CommentPage> => ({
        comments: parentId
          ? [replyTwo]
          : [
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
        totalPages: 2,
      }),
    ),
    listFirstRepliesBatch: vi.fn().mockImplementation(async ({ discussionId, parentIds }) =>
      Object.fromEntries(
        parentIds.map((id: string) => [
          id,
          {
            comments: [
              {
                ...replyOne,
                comment: {
                  ...replyOne.comment,
                  body: {
                    source: { value: `${discussionId} First reply`, mimeType: "text/plain" },
                  },
                },
              },
            ],
            page: 1,
            totalPages: 2,
          },
        ]),
      ),
    ),
    getViewerCommentPolicy: vi
      .fn()
      .mockResolvedValue({ identity: null, canModerate: true, editWindowSeconds: 300 }),
    create: vi.fn().mockResolvedValue(rootComment),
    update: vi.fn().mockResolvedValue(rootComment),
    delete: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}
