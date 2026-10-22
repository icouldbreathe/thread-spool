import { useState, useCallback } from "react";
import CommentForm from "./ui/components/form/CommentForm";
import CommentList from "./ui/components/CommentList";
import InfoButton from "@/react/ui/components/InfoButton";
import {
  CommentActionProvider,
  type ActiveAction,
} from "./client/context/CommentActionContext";
import {
  ThreadSpoolProvider,
  type ThreadSpoolProviderProps,
} from "./client/context/ThreadSpoolContext";
import { ReplyBatcherProvider } from "./client/context/ReplyBatcherContext";
import { useThreadSpoolSession } from "./client/context/SessionContext";
import { useQueryClient } from "@tanstack/react-query";
import type {
  Comment,
  CommentView,
  CommentSortBy,
  DiscussionAuthorIdentity,
} from "@/core/types";
import { ErrorBoundary } from "react-error-boundary";
import ErrorMessage from "./ui/components/ErrorMessage";
import IconChevronRight from "@/react/ui/components/icons/IconChevronRight";

import SlideExpand from "./ui/components/SlideExpand";

export interface ThreadSpoolProps
  extends Partial<Omit<ThreadSpoolProviderProps, "children">> {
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

function ThreadSpoolView({
  discussionId,
  discussionAuthorIdentity,
}: {
  discussionId: string;
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const queryClient = useQueryClient();
  const { sessionKey } = useThreadSpoolSession();

  // Resetting the boundary re-renders with refetched data instead of
  // reloading the page. refetchQueries (not invalidateQueries) because the
  // content observers are unmounted while the boundary shows the fallback:
  // an invalidation would trigger no refetch at all, whereas refetch starts
  // the fetch immediately, so the remounted content subscribes to the
  // in-flight fetch.
  const onReset = () => {
    void Promise.all([
      queryClient.refetchQueries({
        queryKey: ["comments", discussionId],
      }),
      queryClient.refetchQueries({
        queryKey: ["replies", discussionId],
      }),
      queryClient.refetchQueries({
        queryKey: ["viewerPolicy", sessionKey],
      }),
    ]);
  };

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
          onReset={onReset}
        >
          <ThreadSpoolContent
            discussionId={discussionId}
            discussionAuthorIdentity={discussionAuthorIdentity}
          />
        </ErrorBoundary>
      </SlideExpand>
    </section>
  );
}

/**
 * Renders one discussion's comment thread.
 *
 * Can be rendered directly with `adapter` and `sessionKey` props (self-contained
 * convenience overload), or within a parent `ThreadSpoolProvider`.
 * See docs/architecture/integration-contract.md and docs/architecture/target-library.md.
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
    queryClient,
  } = props;

  const view = (
    <ThreadSpoolView
      discussionId={discussionId}
      discussionAuthorIdentity={discussionAuthorIdentity}
    />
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
        queryClient={queryClient}
      >
        {view}
      </ThreadSpoolProvider>
    );
  }

  return view;
}
