import { useState, useCallback, useEffect, useMemo } from "react";
import { ErrorBoundary } from "react-error-boundary";
import type { Comment, CommentView } from "@/core/models/comment";
import type { CommentSortBy } from "@/core/adapter";
import type { DiscussionOwner } from "@/core/policy";
import { DiscussionProvider } from "../../client/context/DiscussionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import { DiscussionInteractionProvider } from "./DiscussionInteractionContext";
import { useDiscussionReset } from "../../client/hooks/useDiscussionReset";
import { Composer } from "../forms/Composer";
import CommentFeed from "../comments/CommentFeed";
import ErrorMessage from "../feedback/ErrorMessage";
import { getErrorMessage } from "../feedback/errorMessages";
import { joinClasses } from "../utils/classNames";
import { usePresentation } from "../context/PresentationContext";
import { UI_MOTION, motionStyle } from "../utils/motion";
import styles from "./Discussion.module.css";

interface DiscussionProps {
  discussionId: string;
  discussionOwner?: DiscussionOwner;
}

export function Discussion({ discussionId, discussionOwner }: DiscussionProps) {
  const { classNames } = usePresentation();
  const onReset = useDiscussionReset(discussionId);
  const identity = useMemo(
    () => ({ discussionId, discussionOwner }),
    [discussionId, discussionOwner],
  );
  const { sortOptions } = useThreadSpoolConfig();
  const [selectedSort, setSortBy] = useState<CommentSortBy | null>(null);
  // The first option until the reader picks one, and again if theirs is withdrawn.
  const sortBy = sortOptions.some((option) => option.value === selectedSort)
    ? (selectedSort as CommentSortBy)
    : sortOptions[0].value;
  const [page, setPage] = useState(1);
  const [highlight, setHighlight] = useState<{ id: string } | null>(null);
  const highlightedCommentId = highlight?.id ?? null;

  useEffect(() => {
    if (!highlight) return;
    const timer = setTimeout(() => {
      setHighlight((current) => (current === highlight ? null : current));
    }, UI_MOTION.highlightDwell);
    return () => clearTimeout(timer);
  }, [highlight]);

  const onCommentCreated = useCallback(
    (newComment?: CommentView | Comment) => {
      if (newComment) {
        const id = "comment" in newComment ? newComment.comment.id : newComment.id;
        const parentId =
          "comment" in newComment ? newComment.comment.parentId : newComment.parentId;

        setHighlight({ id });

        if (!parentId) {
          if (sortBy === "newest") {
            setPage(1);
          }
        }
      }
    },
    [sortBy],
  );

  // Every thread node reads this context, so the value changes only when an interaction does:
  // a page, a sort or a reset re-renders the discussion without touching one. Comment cards
  // keep their inline form selection locally, so opening or closing one reaches no other card.
  const interactions = useMemo(
    () => ({ highlightedCommentId, onCommentCreated }),
    [highlightedCommentId, onCommentCreated],
  );

  return (
    <DiscussionProvider value={identity}>
      <DiscussionInteractionProvider value={interactions}>
        <section
          className={joinClasses("thread-spool-root", styles.root, classNames.root)}
          style={motionStyle}
          aria-label="Comments"
        >
          <ErrorBoundary
            fallbackRender={({ error, resetErrorBoundary }) => (
              <ErrorMessage
                message={getErrorMessage(
                  error,
                  "Something went wrong while displaying the discussion.",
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
