import { infiniteQueryOptions, queryOptions, type QueryClient } from "@tanstack/react-query";
import type { ThreadSpoolAdapter, RootsParams } from "@/core/adapter";

export const threadSpoolKeys = {
  comments: (discussionId: string) => ["comments", discussionId] as const,
  rootPage: ({ discussionId, sortBy, page, limit, previewLimit }: Omit<RootsParams, "signal">) =>
    ["comments", discussionId, "roots", sortBy, page, limit, previewLimit] as const,
  replyPages: (discussionId: string, parentId: string, limit: number) =>
    ["comments", discussionId, "replies", parentId, limit] as const,
  viewer: (sessionKey: string | null, discussionId: string) =>
    ["viewer", sessionKey, discussionId] as const,
};

export function invalidateDiscussionComments(
  client: QueryClient,
  discussionId: string,
): Promise<void> {
  return client.invalidateQueries({ queryKey: threadSpoolKeys.comments(discussionId) });
}

export function rootCommentsOptions(
  adapter: ThreadSpoolAdapter,
  params: Omit<RootsParams, "signal">,
  staleTime: number,
) {
  return queryOptions({
    queryKey: threadSpoolKeys.rootPage(params),
    queryFn: ({ signal }) => adapter.getRoots({ ...params, signal }),
    staleTime,
  });
}

export function repliesOptions(
  adapter: ThreadSpoolAdapter,
  discussionId: string,
  parentId: string,
  limit: number,
  staleTime: number,
) {
  return infiniteQueryOptions({
    queryKey: threadSpoolKeys.replyPages(discussionId, parentId, limit),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      adapter.getReplies({ discussionId, parentId, limit, continuation: pageParam, signal }),
    getNextPageParam: (last) => last.continuation ?? undefined,
    staleTime,
  });
}

export function viewerOptions(
  adapter: ThreadSpoolAdapter,
  sessionKey: string | null,
  discussionId: string,
  staleTime: number,
) {
  return queryOptions({
    queryKey: threadSpoolKeys.viewer(sessionKey, discussionId),
    queryFn: ({ signal }) => adapter.getViewer({ discussionId, signal }),
    staleTime,
  });
}
