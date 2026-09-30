import { lazy } from "react";
import { useInfiniteReplies } from "../../client/hooks/useCommentsQuery";
import CommentCard from "./CommentCard";
import ErrorMessage from "./ErrorMessage";
import CommentLoading from "./CommentLoading";
import { ReplyThreadBranch, CollapsedThreadBranch } from "./ThreadLines";
import { COMMENT_LAYOUT } from "../utils/layout";
import type { CommentView } from "@/core/types";
import { useCommentActions } from "../../client/context/CommentActionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";
import Throbber from "./Throbber";

// Dynamic import for virtualization
const Virtuoso = lazy(() =>
  import("react-virtuoso").then(m => ({ default: m.Virtuoso }))
);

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
  const { repliesPerPage } = useThreadSpoolConfig();
  const {
    data,
    isLoading,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useInfiniteReplies(
    discussionId,
    parentId,
    expanded,
    repliesPerPage,
    totalReplies
  );

  const replies = data?.pages.flatMap(page => page.comments) ?? [];

  return (
    <div style={{ marginLeft: COMMENT_LAYOUT.CONTENT_INDENT }}>
      <div className="relative">
        {!expanded && (
          <>
            <CollapsedThreadBranch onClick={() => setExpanded(!expanded)} />
            <button
              onClick={() => setExpanded(!expanded)}
              className="decoration thread-line text-sm text-foreground/60 decoration-dashed underline-offset-4 hover:text-accent [.thread-group:has(.thread-line:hover)_&]:text-accent"
            >
              {`View ${totalReplies} repl${totalReplies === 1 ? "y" : "ies"}`}
            </button>
          </>
        )}
      </div>

      {expanded && (
        <div
          className={`transition-opacity duration-200 ${
            isLoading ? "opacity-50" : "opacity-100"
          }`}
        >
          <CommentLoading loading={isLoading} count={2} />

          {replies.length > 0 &&
            (replies.length > 10 ? (
              <Virtuoso
                useWindowScroll
                data={replies}
                itemContent={(_index, r) => {
                  const reply = r as CommentView;
                  return (
                    <div className="relative flex flex-col">
                      <ReplyThreadBranch
                        isLast={reply === replies[replies.length - 1]}
                        onClick={() => setExpanded(!expanded)}
                      />
                      <CommentCard
                        view={reply}
                        isHighlighted={highlightedCommentId === reply.comment.id}
                      />
                    </div>
                  );
                }}
              />
            ) : (
              <ul>
                {replies.map(r => (
                  <li
                    key={`${r.comment.id}-${r.comment.timestamps.updatedAt ?? r.comment.timestamps.createdAt}`}
                  >
                    <div className="relative flex flex-col">
                      <ReplyThreadBranch
                        isLast={r === replies[replies.length - 1]}
                        onClick={() => setExpanded(!expanded)}
                      />
                      <CommentCard
                        view={r}
                        isHighlighted={highlightedCommentId === r.comment.id}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ))}

          {hasNextPage && (
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="mt-2 text-sm text-foreground/60 decoration-dashed underline-offset-4 hover:text-accent disabled:opacity-50"
            >
              {isFetchingNextPage ? <Throbber /> : "Load more replies.."}
            </button>
          )}

          {error && <ErrorMessage error={error} variant="inline" />}
        </div>
      )}
    </div>
  );
}

export default Replies;
