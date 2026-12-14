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
  // Newest until the reader picks one, and again if theirs is withdrawn.
  const sortBy = sortOptions.some((option) => option.value === selectedSort)
    ? (selectedSort as CommentSortBy)
    : "newest";
  const [page, setPage] = useState(1);
  // A new comment is highlighted from the moment it exists. Its card's animation
  // runs only once it is on screen, so a slow refresh or a page change cannot use
  // up the highlight before the reader can see it, and the card reports when the
  // animation ends, which is the end of the highlight.
  const [highlight, setHighlight] = useState<{
    id: string;
    reply: boolean;
    shown: boolean;
  } | null>(null);
  const highlightedCommentId = highlight?.id ?? null;
  // Replies posted here, kept until the replies shown include them. A refetch alone
  // does not bring a reply into view when its parent shows only some of its replies.
  const [postedReplies, setPostedReplies] = useState<PostedReplies>(noPostedReplies);
  // The name a guest last posted under, so the discussion's other forms start from it.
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

      // Without a comment to show, the refetch alone brings the reply in. A comment
      // that does not answer the one posted to is an adapter error, and keeping it
      // could nest a comment under itself.
      if (parentId !== null && comment !== null) {
        if (comment.parentId === parentId && comment.id !== parentId) {
          setPostedReplies((current) => addPostedReply(current, parentId, comment));
        } else {
          console.warn(
            "ThreadSpool: the adapter's create returned a comment that does not answer the comment it was posted to; the discussion will show it once it refetches.",
          );
        }
      }

      // A comment already on screen will not report again, so its dwell
      // restarts at once; any other waits until it renders. Without an ID there
      // is nothing to highlight.
      if (id !== null) {
        setHighlight((current) => ({
          id,
          reply: Boolean(parentId),
          shown: current?.id === id && current.shown,
        }));
      }

      // A new root belongs at the top of newest. Showing it there takes the reader
      // from whatever sort and page they were on, so it is where they look.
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

  // Every thread node reads this context, so the value changes only when an interaction does:
  // a page, a sort or a reset re-renders the discussion without touching one. Comment cards
  // keep their inline form selection locally, so opening or closing one reaches no other card.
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
