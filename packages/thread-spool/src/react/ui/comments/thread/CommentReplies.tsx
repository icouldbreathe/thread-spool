import type { ReplySlice } from "@/core/types";
import { useReplies } from "../../../client/hooks/useReplies";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolContext";
import ErrorMessage from "../../feedback/ErrorMessage";
import { getErrorMessage } from "../../feedback/errorMessages";
import Throbber from "../../primitives/Throbber";
import CommentThread from "./CommentThread";
import styles from "./thread.module.css";

interface Props {
  parentId: string;
  preview: ReplySlice | null;
  directReplyCount: number;
  depth: number;
  active: boolean;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
}
export default function Replies({
  parentId,
  preview,
  directReplyCount,
  depth,
  active,
  expanded,
  setExpanded,
}: Props) {
  const { maxIndentationDepth } = useThreadSpoolConfig();
  const { items, hasMore, isFetching, hasError, error, reveal, retry } = useReplies({
    parentId,
    preview,
    directReplyCount,
    active: active && expanded,
  });
  if (!items.length && !hasMore && !hasError) return null;
  return (
    <div
      className={styles.replies}
      style={depth >= maxIndentationDepth ? { marginInlineStart: 0 } : undefined}
    >
      {items.length > 0 && (
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Hide" : "View"} {directReplyCount}{" "}
          {directReplyCount === 1 ? "reply" : "replies"}
        </button>
      )}
      <div hidden={!expanded} aria-busy={isFetching}>
        <ul>
          {items.map((node, index) => (
            <CommentThread
              key={node.kind === "comment" ? node.view.comment.id : node.id}
              node={node}
              depth={depth + 1}
              active={active && expanded}
              isLast={index === items.length - 1}
            />
          ))}
        </ul>
        {hasMore && !hasError && (
          <button
            type="button"
            className={styles.loadMore}
            disabled={isFetching}
            onClick={() => void reveal()}
          >
            {isFetching ? <Throbber /> : "Load more replies"}
          </button>
        )}
        {hasError && (
          <>
            <ErrorMessage
              message={getErrorMessage(
                error,
                "Something went wrong while loading replies. Please try again.",
              )}
              variant="inline"
            />
            <button
              type="button"
              className={styles.loadMore}
              disabled={isFetching}
              onClick={() => void retry()}
            >
              Try again
            </button>
          </>
        )}
      </div>
    </div>
  );
}
