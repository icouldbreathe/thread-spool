import type { QueryClient } from "@tanstack/react-query";
import { threadSpoolKeys } from "./queries";

export interface CommentWriteTarget {
  discussionId: string;
  parentId?: string | null;
}

export async function invalidateCommentReads(
  client: QueryClient,
  target: CommentWriteTarget,
): Promise<void> {
  await Promise.all([
    client.invalidateQueries({ queryKey: threadSpoolKeys.comments(target.discussionId) }),
    ...(target.parentId
      ? [
          client.invalidateQueries({
            queryKey: threadSpoolKeys.replyPrefix(target.discussionId, target.parentId),
          }),
        ]
      : []),
  ]);
}
