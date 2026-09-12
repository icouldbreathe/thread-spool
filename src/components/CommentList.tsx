import { memo, useRef, useEffect } from "react";
import CommentLoading from "./CommentLoading";
import CommentNav from "./CommentNav";
import ErrorMessage from "./ErrorMessage";
import { usePaginatedComments } from "../hooks/useCommentsQuery";
import { COMMENTS_CONFIG } from "../utils/config";
import CommentThread from "./CommentThread";

interface Props {
  postId: string;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  page: number;
  setPage: (page: number) => void;
  onTotalPagesChange?: (pages: number) => void;
}

function CommentList({
  postId,
  sortOrder,
  setSortOrder,
  page,
  setPage,
  onTotalPagesChange,
}: Props) {
  const commentListRef = useRef<HTMLUListElement | null>(null);

  const { data, isLoading, isFetching, error, refetch } = usePaginatedComments(
    postId,
    sortOrder,
    page,
    COMMENTS_CONFIG.COMMENTS_PER_PAGE
  );

  const comments = data?.comments ?? [];
  const totalPages = data?.total_pages ?? 1;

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
            key={c.id}
            comment={c}
            postId={postId}
            isReloading={isReloading}
          />
        ))}
      </ul>

      {comments.length > COMMENTS_CONFIG.SHOW_BOTTOM_NAV_COMMENTS_THRESHOLD && (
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
