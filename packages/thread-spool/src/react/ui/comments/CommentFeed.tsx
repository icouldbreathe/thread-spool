import { memo, useEffect, useRef } from "react";
import type { CommentSortBy } from "@/core/adapter";
import { useRootComments } from "../../client/hooks/useRootComments";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import ThreadNode from "./thread/ThreadNode";
import CommentsLoading from "./CommentsLoading";
import FeedNavigation from "../navigation/FeedNavigation";
import ErrorMessage from "../feedback/ErrorMessage";
import { getErrorMessage } from "../feedback/errorMessages";
import LoadingIndicator from "../primitives/LoadingIndicator";
import styles from "./comments.module.css";

interface Props {
  sortBy: CommentSortBy;
  setSortBy: (sortBy: CommentSortBy) => void;
  page: number;
  setPage: (page: number) => void;
}

function CommentFeed({ sortBy, setSortBy, page, setPage }: Props) {
  const listRef = useRef<HTMLUListElement | null>(null);
  const { commentsPerPage } = useThreadSpoolConfig();
  const { data, isLoading, isFetching, isPlaceholderData, isError, error, refetch } =
    useRootComments(sortBy, page);
  const totalPages =
    data?.totalRootCount === undefined
      ? undefined
      : Math.ceil(data.totalRootCount / commentsPerPage);

  useEffect(() => {
    if (
      data &&
      !isPlaceholderData &&
      !isError &&
      totalPages !== undefined &&
      page > Math.max(1, totalPages)
    )
      setPage(Math.max(1, totalPages));
  }, [data, isPlaceholderData, isError, totalPages, page, setPage]);

  const failure = isError ? (
    <ErrorMessage
      message={getErrorMessage(
        error,
        "Something went wrong while loading comments. Please try again.",
      )}
      retry={refetch}
    />
  ) : null;
  if (!data)
    return (
      failure ?? (
        <div className={styles.loading}>
          <CommentsLoading loading count={3} immediate type="text" />
        </div>
      )
    );

  const nav = (
    <FeedNavigation
      sortBy={sortBy}
      setSortBy={setSortBy}
      page={page}
      setPage={setPage}
      totalPages={totalPages}
      hasNextPage={data.hasNextPage}
      scrollToTopRef={null}
      className={styles.feedNavigation}
    />
  );

  return (
    <>
      {nav}
      {failure}
      {(isLoading || isFetching) && (
        <p className={styles.refreshStatus} role="status">
          <LoadingIndicator /> Updating comments…
        </p>
      )}
      {data.items.length === 0 ? (
        <p className={styles.empty}>
          {page === 1 ? (
            <>
              No comments yet.
              <br />
              Be the first!
            </>
          ) : (
            "No comments on this page."
          )}
        </p>
      ) : (
        <ul className={styles.list} ref={listRef}>
          {data.items.map((node) => (
            <ThreadNode
              key={node.kind === "comment" ? node.view.comment.id : node.id}
              node={node}
              depth={0}
              active
            />
          ))}
        </ul>
      )}
      {data.items.length > 5 && (
        <FeedNavigation
          sortBy={sortBy}
          setSortBy={setSortBy}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          hasNextPage={data.hasNextPage}
          scrollToTopRef={listRef}
        />
      )}
    </>
  );
}
export default memo(CommentFeed);
