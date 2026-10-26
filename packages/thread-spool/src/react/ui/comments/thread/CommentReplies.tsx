import { getErrorMessage } from "../../feedback/errorMessages";
import styles from "./thread.module.css";
import { useInfiniteReplies } from "../../../client/hooks/useCommentsQuery";
import CommentCard from "../card/CommentCard";
import ErrorMessage from "../../feedback/ErrorMessage";
import CommentLoading from "../CommentLoading";
import { ReplyThreadBranch, CollapsedThreadBranch } from "./ThreadLines";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import { useCommentActions } from "../../../client/context/CommentActionContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolContext";
import Throbber from "../../primitives/Throbber";

interface RepliesProps {
  parentId: string;
  discussionId: string;
  totalReplies: number;
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
}

function Replies({
  parentId,
  discussionId,
  totalReplies,
  expanded,
  setExpanded,
}: RepliesProps) {
  const { highlightedCommentId } = useCommentActions();
  const { classNames } = usePresentation();
  const { repliesPerPage } = useThreadSpoolConfig();
  const {
    data,
    isLoading,
    error,
    isError,
    refetch,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteReplies(
    discussionId,
    parentId,
    expanded,
    repliesPerPage,
    totalReplies
  );

  const replies = data?.pages.flatMap(page => page.comments) ?? [];

  return (
    <div className={styles.replies}>
      <div className={expanded ? undefined : styles.collapsedReplies}>
        {!expanded && (
          <>
            <CollapsedThreadBranch onClick={() => setExpanded(!expanded)} />
            <button
              onClick={() => setExpanded(!expanded)}
              className={styles.toggle}
              aria-expanded={expanded}
            >
              {`View ${totalReplies} repl${totalReplies === 1 ? "y" : "ies"}`}
            </button>
          </>
        )}
      </div>

      {expanded && (
        <div
          aria-busy={isFetching}
        >
          <CommentLoading loading={isLoading} count={2} />

          {replies.length > 0 && (
            <ul>
              {replies.map(r => (
                <li
                  key={`${r.comment.id}-${r.comment.timestamps.updatedAt ?? r.comment.timestamps.createdAt}`}
                  className={joinClasses("thread-spool-reply", styles.reply, classNames.reply)}
                >
                    <ReplyThreadBranch
                      isLast={r === replies[replies.length - 1]}
                      onClick={() => setExpanded(!expanded)}
                    />
                    <CommentCard
                      view={r}
                      isHighlighted={highlightedCommentId === r.comment.id}
                    />
                </li>
              ))}
            </ul>
          )}

          {hasNextPage && !isFetchNextPageError && (
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetching}
              className={styles.loadMore}
            >
              {isFetchingNextPage ? <Throbber /> : "Load more replies.."}
            </button>
          )}

          {isError && (
            <>
              <ErrorMessage message={getErrorMessage(error, "Something went wrong while loading replies. Please try again.")} variant="inline" />
              <button
                type="button"
                onClick={() => isFetchNextPageError ? fetchNextPage() : refetch()}
                disabled={isFetching}
                className={styles.loadMore}
              >
                Try again
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default Replies;
