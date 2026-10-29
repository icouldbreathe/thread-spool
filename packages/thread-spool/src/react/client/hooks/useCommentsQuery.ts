import { isCancelledError, useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type { CommentPage, CommentSortBy } from "@/core/types";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { useReplyBatcher } from "../context/ReplyBatcherContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import { commentPageOptions, threadSpoolKeys } from "../queries";

// Paginated comments (top-level)
export function usePaginatedComments(
  discussionId: string,
  sortBy: CommentSortBy,
  page: number,
  limit = 10
) {
  const adapter = useThreadSpoolAdapter();
  const { commentsStaleTimeMs } = useThreadSpoolConfig();

  const query = useQuery({
    ...commentPageOptions(adapter, { discussionId, sortBy, page, limit }, commentsStaleTimeMs),
    placeholderData: previousData => previousData, // Keep previous data while loading
    throwOnError: false,
  });
  const { error, isError, errorUpdatedAt } = query;
  useEffect(() => {
    if (!isError) return;
    console.error("Failed to load comments:", error);
  }, [error, isError, errorUpdatedAt]);
  return query;
}

interface ReplyVisibility {
  scope: { key: string };
  pages: number;
  pending: boolean;
  failure: { error: unknown; page: number } | null;
}

function initialVisibility(key: string): ReplyVisibility {
  return { scope: { key }, pages: 1, pending: false, failure: null };
}

function includesPage(data: InfiniteData<CommentPage> | undefined, page: number) {
  return data?.pageParams.some((param, index) => param === page && data.pages[index]?.page === page) ?? false;
}

// Shared reply pages, with reveal intent owned by each local observer.
export function useInfiniteReplies(
  discussionId: string,
  parentId: string,
  enabled: boolean,
  limit: number,
  totalReplies?: number
) {
  const adapter = useThreadSpoolAdapter();
  const { commentsStaleTimeMs } = useThreadSpoolConfig();
  const batcher = useReplyBatcher();
  const queryClient = useQueryClient();
  const queryKey = threadSpoolKeys.replyPages(discussionId, parentId, limit);
  const contextKey = JSON.stringify(queryKey);
  const [visibility, setVisibility] = useState(() => initialVisibility(contextKey));
  if (visibility.scope.key !== contextKey) {
    setVisibility(initialVisibility(contextKey));
  }
  // A query-context change is distinct from hiding/unmounting. No cleanup flips
  // this ref: Activity can disconnect effects while preserving local state.
  const currentScope = useRef(visibility.scope);
  useLayoutEffect(() => { currentScope.current = visibility.scope; }, [visibility.scope]);

  const query = useInfiniteQuery<CommentPage, unknown>({
    queryKey,
    queryFn: ({ pageParam = 1, signal }): Promise<CommentPage> => {
      const page = typeof pageParam === "number" ? pageParam : 1;
      if (page === 1) {
        return (batcher.fetchFirstPage ?? batcher.loadReplies)(
          parentId,
          limit,
          totalReplies
        );
      }

      return adapter.list({
        discussionId,
        parentId,
        sortBy: "oldest",
        page,
        limit,
        signal,
      });
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const nextPage = allPages.length + 1;

      if (lastPage.comments.length < limit) return undefined;

      if (totalReplies !== undefined) {
        const calculatedTotalPages = Math.ceil(totalReplies / limit);
        if (nextPage <= calculatedTotalPages) return nextPage;
      }

      return nextPage <= lastPage.totalPages ? nextPage : undefined;
    },
    enabled,
    staleTime: commentsStaleTimeMs,
    gcTime: 0,
    refetchOnMount: true,
    throwOnError: false,
  });
  const { error, isError, errorUpdatedAt } = query;
  useEffect(() => {
    if (!isError) return;
    console.error("Failed to load replies:", error);
  }, [error, isError, errorUpdatedAt]);
  // Shared success makes a failed local request obsolete, without revealing it.
  if (visibility.scope.key === contextKey && !visibility.pending && visibility.failure !== null && includesPage(query.data, visibility.failure.page)) {
    setVisibility({ ...visibility, failure: null });
  }

  async function revealReplies(requestedPage: number) {
    const scope = visibility.scope;
    const update = (change: (current: ReplyVisibility) => ReplyVisibility) => {
      setVisibility(current => current.scope === scope ? change(current) : current);
    };
    update(current => ({ ...current, pending: true }));
    try {
      let data = queryClient.getQueryData<InfiniteData<CommentPage>>(queryKey);
      while (!includesPage(data, requestedPage)) {
        if (currentScope.current !== scope) return;
        const result = await query.fetchNextPage({ cancelRefetch: false, throwOnError: true });
        if (currentScope.current !== scope) return;
        data = queryClient.getQueryData<InfiniteData<CommentPage>>(queryKey);
        if (!includesPage(data, requestedPage) && !result.hasNextPage) {
          update(current => ({ ...current, failure: null }));
          return;
        }
        // With cancelRefetch:false this may have joined a page-one refresh.
        // Only actual page coverage can acknowledge this instance's reveal.
      }
      update(current => ({ ...current, pages: Math.max(current.pages, requestedPage), failure: null }));
    } catch (error) {
      if (!isCancelledError(error)) update(current => ({ ...current, failure: { error, page: requestedPage } }));
    } finally {
      update(current => ({ ...current, pending: false }));
    }
  }

  function loadMoreReplies() {
    return revealReplies(visibility.pages + 1);
  }

  // Activity retains reveal intent while gcTime:0 may collect its shared pages.
  // Restore that coverage before accepting another increment of local depth.
  const restoreRevealedReplies = useEffectEvent(() => { void revealReplies(visibility.pages); });
  useEffect(() => {
    if (enabled && query.data && query.data.pages.length < visibility.pages && query.hasNextPage &&
      !query.isFetching && !query.isError && !visibility.pending && visibility.failure === null) {
      restoreRevealedReplies();
    }
  }, [enabled, query.data, query.hasNextPage, query.isFetching, query.isError, visibility.pages, visibility.pending, visibility.failure]);

  async function retryReplies() {
    if (visibility.failure !== null) await revealReplies(visibility.failure.page);
    else await query.refetch({ cancelRefetch: false });
  }

  return {
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    visibleReplies: query.data?.pages.slice(0, visibility.pages).flatMap(page => page.comments) ?? [],
    hasMoreVisibleReplies: visibility.failure === null && ((query.data?.pages.length ?? 0) > visibility.pages || query.hasNextPage),
    isLoadingMoreReplies: visibility.pending,
    hasReplyError: visibility.failure !== null || (query.isError && !query.isFetchNextPageError),
    replyError: visibility.failure !== null ? visibility.failure.error : query.error,
    loadMoreReplies,
    retryReplies,
  };
}
