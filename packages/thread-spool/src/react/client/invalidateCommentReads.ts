import type { QueryClient } from "@tanstack/react-query";
import { threadSpoolKeys } from "./queries";

export function invalidateCommentReads(
  client: QueryClient,
  target: { discussionId: string },
): Promise<void> {
  return client.invalidateQueries({ queryKey: threadSpoolKeys.comments(target.discussionId) });
}
