import { memo, useRef, useEffect } from "react";
import CommentLoading from "./CommentLoading";
import CommentNav from "./CommentNav";
import ErrorMessage from "./ErrorMessage";
import { usePaginatedComments } from "../../client/hooks/useCommentsQuery";
import CommentThread from "./CommentThread";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";

const SHOW_BOTTOM_NAV_COMMENTS_THRESHOLD = 5;

interface Props {
  discussionId: string;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  page: number;
  setPage: (page: number) => void;
  onTotalPagesChange?: (pages: number) => void;
}

function CommentList({
  discussionId,
  sortOrder,
  setSortOrder,
  page,
  setPage,
  onTotalPagesChange,
}: Props) {
  const commentListRef = useRef<HTMLUListElement | null>(null);
  const { commentsPerPage } = useThreadSpoolConfig();

  const { data, isLoading, isFetching, error, refetch } = usePaginatedComments(
    discussionId,
    sortOrder,
    page,
    commentsPerPage
  );

  const comments = data?.comments ?? [];
  const totalPages = data?.totalPages ?? 1;

  useEffect(() => {
    onTotalPagesChange?.(totalPages);
  }, [totalPages, onTotalPagesChange]);

  if (error) {
    return <ErrorMessage error={error} retry={refetch} className="mt-8" />;
  }

  const showLoadingSkeleton =
    (isLoading || isFetching) && comments.length === 0;

  if (showLoadingSkeleton) {
    return <CommentLoading loading count={3} />;
  }

  if (comments.length === 0) {
    return (
      <p className="mt-12 text-center opacity-80">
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
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          scrollToTopRef={null}
        />
      )}

      <ul className="mt-8 scroll-mt-42 sm:scroll-mt-34" ref={commentListRef}>
        {comments.map(c => (
          <CommentThread
            key={c.comment.id}
            view={c}
            discussionId={discussionId}
            isReloading={isReloading}
          />
        ))}
      </ul>

      {comments.length > SHOW_BOTTOM_NAV_COMMENTS_THRESHOLD && (
        <CommentNav
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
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
