import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./comments.module.css";
import { memo, useRef, useEffect } from "react";
import CommentLoading from "./CommentLoading";
import CommentNav from "../navigation/CommentNav";
import ErrorMessage from "../feedback/ErrorMessage";
import { usePaginatedComments } from "../../client/hooks/useCommentsQuery";
import CommentThread from "./thread/CommentThread";
import Throbber from "../primitives/Throbber";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";
import type { CommentSortBy } from "@/core/types";

const SHOW_BOTTOM_NAV_COMMENTS_THRESHOLD = 5;

interface Props {
  discussionId: string;
  sortBy: CommentSortBy;
  setSortBy: (sortBy: CommentSortBy) => void;
  page: number;
  setPage: (page: number) => void;
  onTotalPagesChange?: (pages: number) => void;
}

function CommentList({
  discussionId,
  sortBy,
  setSortBy,
  page,
  setPage,
  onTotalPagesChange,
}: Props) {
  const commentListRef = useRef<HTMLUListElement | null>(null);
  const { commentsPerPage } = useThreadSpoolConfig();

  const { data, isLoading, isFetching, isPlaceholderData, error, isError, refetch } =
    usePaginatedComments(discussionId, sortBy, page, commentsPerPage);

  const comments = data?.comments ?? [];
  const totalPages = data?.totalPages ?? 1;

  useEffect(() => {
    onTotalPagesChange?.(totalPages);
  }, [totalPages, onTotalPagesChange]);

  useEffect(() => {
    if (data && !isPlaceholderData && !isError && page > Math.max(1, totalPages)) {
      setPage(Math.max(1, totalPages));
    }
  }, [data, isPlaceholderData, isError, page, totalPages, setPage]);

  if (isError) {
    return (
      <ErrorMessage
        message={getErrorMessage(
          error,
          "Something went wrong while loading comments. Please try again.",
        )}
        retry={refetch}
      />
    );
  }

  const showLoadingSkeleton =
    (isLoading || isFetching || page > Math.max(1, totalPages)) && comments.length === 0;

  if (showLoadingSkeleton) {
    return (
      <div className={styles.loading}>
        <CommentLoading loading count={3} immediate type="text" />
      </div>
    );
  }

  if (comments.length === 0) {
    return (
      <p className={styles.empty}>
        No comments yet.
        <br />
        Be the first!
      </p>
    );
  }

  const isReloading = isLoading || isFetching;

  return (
    <>
      {comments.length > 0 && (
        <CommentNav
          sortBy={sortBy}
          setSortBy={setSortBy}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          scrollToTopRef={null}
        />
      )}

      {isReloading && (
        <p className={styles.refreshStatus} role="status">
          <Throbber /> Updating comments…
        </p>
      )}
      <ul className={styles.list} ref={commentListRef}>
        {comments.map((c) => (
          <CommentThread key={c.comment.id} view={c} discussionId={discussionId} />
        ))}
      </ul>

      {comments.length > SHOW_BOTTOM_NAV_COMMENTS_THRESHOLD && (
        <CommentNav
          sortBy={sortBy}
          setSortBy={setSortBy}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          scrollToTopRef={commentListRef}
        />
      )}
    </>
  );
}

export default memo(CommentList);
