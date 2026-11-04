import { queryOptions } from "@tanstack/react-query";
import type { CommentSortBy, ThreadSpoolAdapter, ThreadSpoolAdapterListInput } from "@/core/types";

export const threadSpoolKeys = {
  comments: (discussionId: string) => ["comments", discussionId] as const,
  commentPage: (discussionId: string, sortBy: CommentSortBy, page: number, limit: number) =>
    ["comments", discussionId, sortBy, page, limit] as const,
  replies: (discussionId: string) => ["replies", discussionId] as const,
  replyPrefix: (discussionId: string, parentId: string) =>
    ["replies", discussionId, parentId] as const,
  replyPages: (discussionId: string, parentId: string, limit: number) =>
    ["replies", discussionId, parentId, limit] as const,
  viewerPolicy: (sessionKey: string | null) => ["viewerPolicy", sessionKey] as const,
};

export function commentPageOptions(
  adapter: ThreadSpoolAdapter,
  { discussionId, sortBy, page, limit }: Omit<ThreadSpoolAdapterListInput, "parentId" | "signal">,
  staleTime: number,
) {
  const normalizedSortBy = sortBy === "desc" ? "newest" : sortBy === "asc" ? "oldest" : sortBy;

  return queryOptions({
    queryKey: threadSpoolKeys.commentPage(discussionId, normalizedSortBy, page, limit),
    queryFn: ({ signal }) =>
      adapter.list({
        discussionId,
        sortBy: normalizedSortBy,
        page,
        limit,
        signal,
      }),
    staleTime,
  });
}

export function viewerPolicyOptions(
  adapter: ThreadSpoolAdapter,
  sessionKey: string | null,
  staleTime: number,
) {
  return queryOptions({
    queryKey: threadSpoolKeys.viewerPolicy(sessionKey),
    queryFn: ({ signal }) => adapter.getViewerCommentPolicy(signal),
    staleTime,
  });
}
