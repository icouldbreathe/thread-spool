import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import type { CommentSortBy } from "@/core/adapter";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolConfigContext";
import { useDiscussionId } from "../context/DiscussionContext";
import { rootCommentsOptions } from "../queries";

export function useRootComments(sortBy: CommentSortBy, page: number) {
  const adapter = useThreadSpoolAdapter();
  const discussionId = useDiscussionId();

  const {
    commentsPerPage: limit,
    replyPreviewSize: previewLimit,
    commentsStaleTimeMs,
  } = useThreadSpoolConfig();

  const query = useQuery({
    ...rootCommentsOptions(
      adapter,
      { discussionId, sortBy, page, limit, previewLimit },
      commentsStaleTimeMs,
    ),
    placeholderData: (previous) => previous,
    throwOnError: false,
  });

  const { error, isError, errorUpdatedAt } = query;
  useEffect(() => {
    if (isError) console.error("Failed to load comments:", error);
  }, [error, isError, errorUpdatedAt]);

  return query;
}
