import type { QueryClient } from "@tanstack/react-query";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import type { CommentPage, ThreadSpoolAdapter } from "@/core/types";
import type { ThreadSpoolProps } from "../../ThreadSpool";

// Mirrors the hard-coded stale time of usePaginatedComments and
// useInfiniteReplies in client/hooks/useCommentsQuery.ts.
const COMMENTS_STALE_TIME_MS = 30_000;

/**
 * The SSR-relevant `ThreadSpool` props. Pass one object to
 * `prefetchThreadSpoolQueries` and spread that same object into
 * `<ThreadSpool>` so the seeded cache keys and the rendered component stay
 * in sync.
 */
export type ThreadSpoolSSRProps = Pick<
  ThreadSpoolProps,
  "discussionId" | "sessionKey" | "config"
> & { adapter: ThreadSpoolAdapter };

/**
 * Warms the package's query cache for content SSR.
 *
 * Seeds exactly the queries the package's hooks run on first render: the root
 * page-one comments query, the viewer-policy query, and the first reply pages
 * (via the adapter's first-replies batch). Keys and option shapes match the
 * hooks so the rendered `<ThreadSpool>` reads from this cache without
 * refetching.
 *
 * Host recipe:
 *
 * ```tsx
 * const props: ThreadSpoolSSRProps = {
 *   adapter,
 *   discussionId,
 *   sessionKey,
 *   config, // optional; resolved like ThreadSpoolProvider
 * };
 * const queryClient = new QueryClient();
 * await prefetchThreadSpoolQueries(queryClient, props);
 * const html = renderToString(
 *   <ThreadSpool {...props} queryClient={queryClient} />
 * );
 * // then: dehydrate(queryClient) and hydrate the client with the same state
 * ```
 */
export async function prefetchThreadSpoolQueries(
  queryClient: QueryClient,
  { adapter, discussionId, sessionKey, config }: ThreadSpoolSSRProps
): Promise<void> {
  const { commentsPerPage, repliesPerPage, policyCacheTimeMs } = {
    ...THREAD_SPOOL_DEFAULTS,
    ...config,
  };

  // Root page one: same key/option shape as the first usePaginatedComments
  // call (ThreadSpoolInner defaults to "newest", page 1).
  const rootPage = await queryClient.fetchQuery({
    queryKey: ["comments", discussionId, "newest", 1, commentsPerPage],
    queryFn: ({ signal }): Promise<CommentPage> =>
      adapter.list({
        discussionId,
        sortBy: "newest",
        page: 1,
        limit: commentsPerPage,
        signal,
      }),
    staleTime: COMMENTS_STALE_TIME_MS,
  });

  // Viewer policy: same key/option shape as useViewerCommentPolicy.
  // `sessionKey` is optional on the props bag; ThreadSpoolProvider defaults
  // it to null, so normalize the same way.
  await queryClient.fetchQuery({
    queryKey: ["viewerPolicy", sessionKey ?? null],
    queryFn: ({ signal }) => adapter.getViewerCommentPolicy(signal),
    staleTime: policyCacheTimeMs,
  });

  // First reply pages: useInfiniteReplies observers mount for expanded
  // threads with direct replies, and their page one normally resolves
  // through the adapter's first-replies batch.
  const parentIds = rootPage.comments
    .filter(view => view.directReplyCount > 0)
    .map(view => view.comment.id);

  if (parentIds.length === 0) return;

  const batch = await adapter.listFirstRepliesBatch({
    discussionId,
    parentIds,
    limit: repliesPerPage,
  });

  for (const parentId of parentIds) {
    const page: CommentPage = batch[parentId] ?? {
      comments: [],
      page: 1,
      totalPages: 1,
    };
    queryClient.setQueryData(["replies", discussionId, parentId], {
      pages: [page],
      pageParams: [1],
    });
  }
}
