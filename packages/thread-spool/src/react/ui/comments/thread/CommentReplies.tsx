import type { ReplySlice } from "@/core/models/commentTree";
import { useReplies } from "../../../client/hooks/useReplies";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolContext";
import { getErrorMessage } from "../../feedback/errorMessages";
import CommentThread from "./CommentThread";
import { ReplyControlRow } from "./ReplyControlRow";
import { ReplyLoadMore } from "./ReplyLoadMore";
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

export default function CommentReplies({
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
        <ReplyControlRow drawLine={depth < maxIndentationDepth} continues={expanded}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? "Hide" : "View"} {directReplyCount}{" "}
            {directReplyCount === 1 ? "reply" : "replies"}
          </button>
        </ReplyControlRow>
      )}
      <div hidden={!expanded} aria-busy={isFetching}>
        <ul>
          {items.map((node, index) => (
            <CommentThread
              key={node.kind === "comment" ? node.view.comment.id : node.id}
              node={node}
              depth={depth + 1}
              active={active && expanded}
              isLast={index === items.length - 1 && !hasMore && !hasError}
            />
          ))}
        </ul>
        {(hasMore || hasError) && (
          <ReplyLoadMore
            drawLine={depth < maxIndentationDepth}
            hasMore={hasMore}
            loading={isFetching}
            errorMessage={
              hasError
                ? getErrorMessage(
                    error,
                    "Something went wrong while loading replies. Please try again.",
                  )
                : null
            }
            onLoadMore={() => void reveal()}
            onRetry={() => void retry()}
          />
        )}
      </div>
    </div>
  );
}
