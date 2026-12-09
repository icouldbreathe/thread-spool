import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CommentSortBy } from "@/core/adapter";
import { useRootComments } from "../../client/hooks/useRootComments";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import ThreadNode from "./thread/ThreadNode";
import CommentsLoading from "./CommentsLoading";
import EmptyFeed from "./EmptyFeed";
import { useTallerThanViewport } from "./useTallerThanViewport";
import FeedNavigation, { type PendingChange } from "../navigation/FeedNavigation";
import ErrorMessage from "../feedback/ErrorMessage";
import { getErrorMessage } from "../feedback/errorMessages";
import controls from "../primitives/primitives.module.css";
import styles from "./comments.module.css";
import { useDiscussionInteractions } from "../discussion/DiscussionInteractionContext";
import { useDiscussion } from "../../client/context/DiscussionContext";

/** Enough to read as a list; a smaller page draws only what it can hold. */
const SKELETON_ROWS = 3;

interface Props {
  sortBy: CommentSortBy;
  setSortBy: (sortBy: CommentSortBy) => void;
  page: number;
  setPage: (page: number) => void;
}

function CommentFeed({ sortBy, setSortBy, page, setPage }: Props) {
  const listRef = useRef<HTMLUListElement | null>(null);
  const { commentsPerPage, sortOptions } = useThreadSpoolConfig();
  const { announcement } = useDiscussionInteractions();
  const { locked } = useDiscussion();
  const { data, isFetching, isPlaceholderData, isError, error, refetch } = useRootComments(
    sortBy,
    page,
  );
  // Which control asked for the page on its way: a sort change also resets the
  // page, so the sort wins when both change together. Derived during render from
  // the previous props, so it is settled before the navigation draws.
  const [previous, setPrevious] = useState({ sortBy, page });
  const [origin, setOrigin] = useState<PendingChange>("page");
  // The page picked from the navigation under the list. It keeps that navigation
  // however short it is, so the control just pressed is not taken away.
  const [pickedBelow, setPickedBelow] = useState<number | null>(null);
  if (sortBy !== previous.sortBy || page !== previous.page) {
    setOrigin(sortBy !== previous.sortBy ? "sort" : "page");
    setPrevious({ sortBy, page });
  }
  // The previous page stays on screen while the one the reader picked loads. A
  // background refetch of the page already shown is not a wait: it stays silent.
  const pending = isPlaceholderData ? origin : undefined;
  // The navigation repeats under the list only when the list is long enough to
  // carry the reader past the one above it.
  const longList = useTallerThanViewport(listRef, Boolean(data?.items.length), data?.items);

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

  // Retrying a page that has nothing of its own to show swaps the failure for the
  // skeleton or the previous page. If it fails again, focus goes to the new button.
  const retryRef = useRef<HTMLButtonElement | null>(null);
  const retryLostFocus = useRef(false);
  // The cleanup runs while the button is still there to be asked about focus.
  const watchRetry = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    retryRef.current = button;
    return () => {
      if (button === document.activeElement) retryLostFocus.current = true;
      retryRef.current = null;
    };
  }, []);
  const loaded = data !== undefined && !isPlaceholderData;
  useLayoutEffect(() => {
    if (!retryLostFocus.current) return;
    const button = retryRef.current;
    // No button and no page yet: the retry is still running.
    if (!button && !loaded) return;
    retryLostFocus.current = false;
    // Focus the reader has since moved elsewhere stays where they put it.
    if (document.activeElement === document.body) button?.focus({ preventScroll: true });
  });

  const failure = isError ? (
    <ErrorMessage
      message={getErrorMessage(error, "We couldn’t load comments. Please try again.")}
      retry={refetch}
      retrying={isFetching}
      retryRef={watchRetry}
    />
  ) : null;
  if (!data) {
    // Known before the first read, unlike the pager, which shares the sort
    // button's row and needs the response to say whether there are pages.
    const showSort = sortOptions.length > 1;
    return (
      failure ?? (
        // The sort button's block brings the navigation's own margins.
        <div className={showSort ? undefined : styles.loading}>
          <CommentsLoading
            loading
            count={Math.min(SKELETON_ROWS, commentsPerPage)}
            immediate
            type="skeleton"
            showSort={showSort}
          />
        </div>
      )
    );
  }

  // Nothing to order or page through. A page still on its way out proves nothing
  // about the discussion.
  const emptyDiscussion =
    !isPlaceholderData && page === 1 && data.items.length === 0 && !data.hasNextPage;

  const nav = emptyDiscussion ? null : (
    <FeedNavigation
      sortOptions={sortOptions}
      sortBy={sortBy}
      setSortBy={setSortBy}
      page={page}
      setPage={(next) => {
        setPickedBelow(null);
        setPage(next);
      }}
      totalPages={totalPages}
      hasNextPage={data.hasNextPage}
      scrollToTopRef={null}
      pending={pending}
      className={styles.feedNavigation}
    />
  );

  return (
    <>
      {nav}
      {failure}
      <p className={controls.visuallyHidden} role="status">
        {pending ? "Updating comments" : announcement}
      </p>
      {emptyDiscussion ? (
        <EmptyFeed variant="discussion" locked={locked} />
      ) : data.items.length === 0 ? (
        <EmptyFeed variant="page" />
      ) : (
        <ul className={styles.list} ref={listRef} aria-busy={pending ? true : undefined}>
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
      {(longList || pickedBelow === page) && (
        <FeedNavigation
          sortOptions={sortOptions}
          sortBy={sortBy}
          setSortBy={setSortBy}
          page={page}
          setPage={(next) => {
            setPickedBelow(next);
            setPage(next);
          }}
          totalPages={totalPages}
          hasNextPage={data.hasNextPage}
          scrollToTopRef={listRef}
          pending={pending}
        />
      )}
    </>
  );
}
export default memo(CommentFeed);
