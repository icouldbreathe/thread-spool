import { useState, useCallback, useMemo } from "react";
import { ErrorBoundary } from "react-error-boundary";
import type { CommentSortBy } from "@/core/adapter";
import type { Comment } from "@/core/models/comment";
import { DiscussionProvider } from "../../client/context/DiscussionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import { DiscussionInteractionProvider } from "./DiscussionInteractionContext";
import {
  addPostedReply,
  noPostedReplies,
  removePostedReply,
  updatePostedReply,
  type PostedReplies,
} from "./postedReplies";
import { useDiscussionReset } from "../../client/hooks/useDiscussionReset";
import { Composer } from "../forms/Composer";
import CommentFeed from "../comments/CommentFeed";
import ErrorMessage from "../feedback/ErrorMessage";
import { getErrorMessage } from "../feedback/errorMessages";
import { joinClasses } from "../utils/classNames";
import { usePresentation } from "../context/PresentationContext";
import styles from "./Discussion.module.css";

interface DiscussionProps {
  discussionId: string;
  discussionOwnerId?: string;
  locked?: boolean;
}

export function Discussion({ discussionId, discussionOwnerId, locked }: DiscussionProps) {
  const { classNames } = usePresentation();
  const onReset = useDiscussionReset(discussionId);

  const identity = useMemo(
    () => ({ discussionId, discussionOwnerId, locked }),
    [discussionId, discussionOwnerId, locked],
  );

  const { sortOptions } = useThreadSpoolConfig();
  const [selectedSort, setSortBy] = useState<CommentSortBy | null>(null);

  // Newest again if the host withdraws the order that the reader picked.
  const sortBy = sortOptions.some((option) => option.value === selectedSort)
    ? (selectedSort as CommentSortBy)
    : "newest";
  const [page, setPage] = useState(1);

  // Cleared when the card reports that its animation has ended.
  const [highlight, setHighlight] = useState<{
    id: string;
    reply: boolean;
    shown: boolean;
  } | null>(null);

  const highlightedCommentId = highlight?.id ?? null;
  // Each is kept until the replies shown include it.
  const [postedReplies, setPostedReplies] = useState<PostedReplies>(noPostedReplies);
  const [guestName, setGuestName] = useState<string>();

  const announcement = highlight?.shown
    ? highlight.reply
      ? "Reply posted"
      : "Comment posted"
    : null;

  const onCommentCreated = useCallback(
    ({
      id,
      comment,
      parentId,
      guestName: postedAs,
    }: {
      id: string | null;
      comment: Comment | null;
      parentId: string | null;
      guestName?: string;
    }) => {
      if (postedAs !== undefined) setGuestName(postedAs);

      // Without a comment, the refetch alone brings the reply in. One that does not answer the
      // comment posted to is an adapter error, and keeping it could nest a comment under itself.
      if (parentId !== null && comment !== null) {
        if (comment.parentId === parentId && comment.id !== parentId) {
          setPostedReplies((current) => addPostedReply(current, parentId, comment));
        } else {
          console.warn(
            "ThreadSpool: the adapter's create returned a comment that does not answer the comment it was posted to; the discussion will show it once it refetches.",
          );
        }
      }

      // A comment already on screen will not report again, so its highlight restarts at once; any
      // other waits until it renders.
      if (id !== null) {
        setHighlight((current) => ({
          id,
          reply: Boolean(parentId),
          shown: current?.id === id && current.shown,
        }));
      }

      if (!parentId) {
        setSortBy("newest");
        setPage(1);
      }
    },
    [],
  );

  const onCommentUpdated = useCallback((comment: Comment) => {
    setPostedReplies((current) => updatePostedReply(current, comment));
  }, []);

  const onCommentDeleted = useCallback((id: string) => {
    setPostedReplies((current) => removePostedReply(current, id));
  }, []);

  const onHighlightShown = useCallback((id: string) => {
    setHighlight((current) =>
      current && current.id === id && !current.shown ? { ...current, shown: true } : current,
    );
  }, []);

  const onHighlightEnd = useCallback((id: string) => {
    setHighlight((current) => (current?.id === id ? null : current));
  }, []);

  // Every thread node reads this context, so the value must change only when an interaction does.
  const interactions = useMemo(
    () => ({
      highlightedCommentId,
      announcement,
      postedReplies,
      guestName,
      onCommentCreated,
      onCommentUpdated,
      onCommentDeleted,
      onHighlightShown,
      onHighlightEnd,
    }),
    [
      highlightedCommentId,
      announcement,
      postedReplies,
      guestName,
      onCommentCreated,
      onCommentUpdated,
      onCommentDeleted,
      onHighlightShown,
      onHighlightEnd,
    ],
  );

  return (
    <DiscussionProvider value={identity}>
      <DiscussionInteractionProvider value={interactions}>
        <section
          className={joinClasses("thread-spool-root", styles.root, classNames.root)}
          aria-label="Comments"
        >
          <ErrorBoundary
            fallbackRender={({ error, resetErrorBoundary }) => (
              <ErrorMessage
                message={getErrorMessage(
                  error,
                  "We couldn’t display the discussion. Please try again.",
                )}
                retry={resetErrorBoundary}
              />
            )}
            onError={(error) => console.error("Failed to render discussion:", error)}
            onReset={onReset}
          >
            <Composer />
            <CommentFeed sortBy={sortBy} setSortBy={setSortBy} page={page} setPage={setPage} />
          </ErrorBoundary>
        </section>
      </DiscussionInteractionProvider>
    </DiscussionProvider>
  );
}
