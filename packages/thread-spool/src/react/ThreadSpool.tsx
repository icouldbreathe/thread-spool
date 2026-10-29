import { useState, useCallback, useEffect } from "react";
import CommentForm from "./ui/forms/CommentForm";
import CommentList from "./ui/comments/CommentList";
import {
  CommentActionProvider,
  type ActiveAction,
} from "./client/context/CommentActionContext";
import {
  ThreadSpoolProvider,
  type ThreadSpoolProviderProps,
} from "./client/context/ThreadSpoolContext";
import { ReplyBatcherProvider } from "./client/context/ReplyBatcherContext";
import type {
  Comment,
  CommentView,
  CommentSortBy,
  DiscussionAuthorIdentity,
} from "@/core/types";

import DiscussionView from "./ui/discussion/DiscussionView";
import "./ui/styles.css";
import type { ThreadSpoolClassNames, ThreadSpoolComponents } from "./ui/types";
import { PresentationProvider } from "./ui/context/PresentationContext";
import { UI_MOTION } from "./ui/utils/motion";

export interface ThreadSpoolProps
  extends Partial<Omit<ThreadSpoolProviderProps, "children">> {
  /**
   * The identifier for the discussion being rendered. Renamed to
   * `discussionId` in strategic refactor 4 alongside the v2 model.
   */
  discussionId: string;
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
  classNames?: ThreadSpoolClassNames;
  components?: ThreadSpoolComponents;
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
  const [highlight, setHighlight] = useState<{ id: string } | null>(null);
  const highlightedCommentId = highlight?.id ?? null;
  useEffect(() => {
    if (!highlight) return;
    const timer = setTimeout(() => {
      setHighlight(current => current === highlight ? null : current);
    }, UI_MOTION.highlightDwell);
    return () => clearTimeout(timer);
  }, [highlight]);

  const onNewComment = useCallback(
    (newComment?: CommentView | Comment) => {
      if (newComment) {
        const id =
          "comment" in newComment ? newComment.comment.id : newComment.id;
        const parentId =
          "comment" in newComment
            ? newComment.comment.parentId
            : newComment.parentId;

        setHighlight({ id });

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

function ThreadSpoolContent({
  discussionId,
  discussionAuthorIdentity,
}: {
  discussionId: string;
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
}) {
  return (
    <ReplyBatcherProvider discussionId={discussionId}>
      <ThreadSpoolInner
        discussionId={discussionId}
        discussionAuthorIdentity={discussionAuthorIdentity}
      />
    </ReplyBatcherProvider>
  );
}

/**
 * Renders one discussion's comment thread.
 *
 * Can be rendered directly with `adapter` and `sessionKey` props (self-contained
 * convenience overload), or within a parent `ThreadSpoolProvider`.
 * See docs/development/reference/integration.md and docs/development/ARCHITECTURE.md.
 */
export default function ThreadSpool(props: ThreadSpoolProps) {
  const {
    discussionId,
    discussionAuthorIdentity,
    adapter,
    sessionKey = null,
    viewer = null,
    onSignIn,
    onSignOut,
    config,
    classNames,
    components,
  } = props;

  const view = (
    <PresentationProvider key={discussionId} classNames={classNames} components={components}>
      <DiscussionView discussionId={discussionId}>
        <ThreadSpoolContent
          discussionId={discussionId}
          discussionAuthorIdentity={discussionAuthorIdentity}
        />
      </DiscussionView>
    </PresentationProvider>
  );

  if (adapter) {
    return (
      <ThreadSpoolProvider
        adapter={adapter}
        sessionKey={sessionKey}
        viewer={viewer}
        onSignIn={onSignIn}
        onSignOut={onSignOut}
        config={config}
      >
        {view}
      </ThreadSpoolProvider>
    );
  }

  return view;
}
