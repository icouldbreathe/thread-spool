import { useState, useCallback, useEffect } from "react";
import CommentForm from "./ui/components/form/CommentForm";
import CommentList from "./ui/components/CommentList";
import InfoButton from "@/react/ui/components/InfoButton";
import {
  CommentActionProvider,
  type ActiveAction,
} from "./client/context/CommentActionContext";
import { ReplyBatcherProvider } from "./client/context/ReplyBatcherContext";
import type { Comment, CommentView, CommentSortBy, DiscussionAuthorIdentity } from "@/core/types";
import { ErrorBoundary } from "react-error-boundary";
import ErrorMessage from "./ui/components/ErrorMessage";
import CommentLoading from "./ui/components/CommentLoading";
import IconChevronRight from "@/react/ui/components/icons/IconChevronRight";

import SlideExpand from "./ui/components/SlideExpand";

export interface ThreadSpoolProps {
  /**
   * The identifier for the discussion being rendered. Renamed to
   * `discussionId` in strategic refactor 4 alongside the v2 model.
   */
  discussionId: string;
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
}

function ThreadSpoolInner({
  discussionId,
  discussionAuthorIdentity,
}: ThreadSpoolProps) {
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(
    null
  );
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [sortBy, setSortBy] = useState<CommentSortBy>("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [highlightedCommentId, setHighlightedCommentId] = useState<
    string | null
  >(null);

  const onNewComment = useCallback(
    (newComment?: CommentView | Comment) => {
      if (newComment) {
        const id =
          "comment" in newComment ? newComment.comment.id : newComment.id;
        const parentId =
          "comment" in newComment
            ? newComment.comment.parentId
            : newComment.parentId;

        setHighlightedCommentId(id);
        setTimeout(() => {
          setHighlightedCommentId(null);
        }, 2000);

        if (!parentId) {
          if (sortBy === "newest") {
            setPage(1);
          } else {
            setPage(totalPages);
          }
        }
      }
    },
    [sortBy, totalPages]
  );
  const onEditSuccess = useCallback(() => { }, []);
  const onDeleteSuccess = useCallback(() => { }, []);

  return (
    <CommentActionProvider
      value={{
        discussionId,
        discussionAuthorIdentity,
        onNewComment,
        onEditSuccess,
        onDeleteSuccess,
        replyTo,
        setReplyTo,
        activeAction,
        setActiveAction,
        highlightedCommentId,
      }}
    >
      <CommentForm />
      <CommentList
        discussionId={discussionId}
        sortBy={sortBy}
        setSortBy={setSortBy}
        page={page}
        setPage={setPage}
        onTotalPagesChange={setTotalPages}
      />
    </CommentActionProvider>
  );
}

/**
 * Renders one discussion's comment thread. Must be rendered within a
 * `ThreadSpoolProvider`, which supplies the `ThreadSpoolAdapter`, session, and
 * config seams. See docs/architecture/integration-contract.md.
 */
export default function ThreadSpool({
  discussionId,
  discussionAuthorIdentity,
}: ThreadSpoolProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  return (
    <section className="mt-8">
      <div className="flex flex-row justify-between">
        <h3 id="comments" className="text-xl font-semibold">
          Comments
        </h3>
        <div className="flex flex-row items-center gap-x-2">
          <InfoButton>
            Limited markdown is supported: links, lists, bold, italics,
            quotes, code blocks.
            <br />
            <br />
            Please be nice!
          </InfoButton>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="cursor-pointer hover:text-accent"
            aria-label={isCollapsed ? "Expand comments" : "Collapse comments"}
            title={isCollapsed ? "Expand comments" : "Collapse comments"}
            aria-expanded={!isCollapsed}
            role="button"
          >
            <IconChevronRight
              aria-label="chevron"
              role="img"
              className={`size-5 transition-transform duration-300 ${isCollapsed ? "rotate-0" : "rotate-90"}`}
            />
          </button>
        </div>
      </div>

      <SlideExpand isOpen={!isCollapsed}>
        {!isMounted ? (
          <div className="mt-8">
            <CommentLoading loading={true} count={3} immediate type="text" />
          </div>
        ) : (
          <ErrorBoundary
            fallbackRender={({ error, resetErrorBoundary }) => (
              <ErrorMessage
                error={
                  error instanceof Error
                    ? error
                    : "An unexpected error occurred"
                }
                retry={resetErrorBoundary}
              />
            )}
            onReset={() => {
              window.location.reload();
            }}
          >
            <ReplyBatcherProvider discussionId={discussionId}>
              <ThreadSpoolInner
                discussionId={discussionId}
                discussionAuthorIdentity={discussionAuthorIdentity}
              />
            </ReplyBatcherProvider>
          </ErrorBoundary>
        )}
      </SlideExpand>
    </section>
  );
}
