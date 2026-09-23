import { useState, useCallback, useEffect } from "react";
import CommentForm from "./ui/components/form/CommentForm";
import CommentList from "./ui/components/CommentList";
import InfoButton from "@/react/ui/components/InfoButton";
import {
  CommentActionProvider,
  type ActiveAction,
} from "./client/context/CommentActionContext";
import { QueryProvider } from "./client/context/QueryProvider";
import { ReplyBatcherProvider } from "./client/context/ReplyBatcherContext";
import { ThreadSpoolProvider } from "./client/context/ThreadSpoolContext";
import type { Comment, ThreadSpoolConfig } from "@/core/types";
import { ErrorBoundary } from "react-error-boundary";
import ErrorMessage from "./ui/components/ErrorMessage";
import CommentLoading from "./ui/components/CommentLoading";
import IconChevronRight from "@/react/ui/components/icons/IconChevronRight";

import SlideExpand from "./ui/components/SlideExpand";

interface CommentSectionProps {
  postId: string;
  config: ThreadSpoolConfig;
}

function CommentSectionInner({ postId }: Pick<CommentSectionProps, "postId">) {
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(
    null
  );
  const [activeAction, setActiveAction] = useState<ActiveAction>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [highlightedCommentId, setHighlightedCommentId] = useState<
    string | null
  >(null);

  const onNewComment = useCallback(
    (newComment?: Comment) => {
      if (newComment) {
        setHighlightedCommentId(newComment.id);
        setTimeout(() => {
          setHighlightedCommentId(null);
        }, 2000);
      }

      if (newComment && !newComment.parentId) {
        if (sortOrder === "desc") {
          setPage(1);
        } else {
          setPage(totalPages);
        }
      }
    },
    [sortOrder, totalPages]
  );
  const onEditSuccess = useCallback(() => { }, []);
  const onDeleteSuccess = useCallback(() => { }, []);

  return (
    <CommentActionProvider
      value={{
        postId,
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
        postId={postId}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
        page={page}
        setPage={setPage}
        onTotalPagesChange={setTotalPages}
      />
    </CommentActionProvider>
  );
}

export default function CommentSection({
  postId,
  config,
}: CommentSectionProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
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
            Signing in with GitHub gives access to your username and email
            address only.
            <br />
            <br />
            Your email address will not be displayed.
            <br />
            <br />
            Limited markdown is supported: links, lists, bold, italics, quotes,
            code blocks.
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
            <ThreadSpoolProvider config={config}>
              <QueryProvider>
                <ReplyBatcherProvider postId={postId}>
                  <CommentSectionInner postId={postId} />
                </ReplyBatcherProvider>
              </QueryProvider>
            </ThreadSpoolProvider>
          </ErrorBoundary>
        )}
      </SlideExpand>
    </section>
  );
}
