import { useCallback } from "react";
import type { CommentNode, ReplySlice } from "@/core/models/commentTree";
import { useReplies } from "../../../client/hooks/useReplies";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { getErrorMessage } from "../../feedback/errorMessages";
import ThreadNode from "./ThreadNode";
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

const idOf = (node: CommentNode) => (node.kind === "comment" ? node.view.comment.id : node.id);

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

  const toggle = useCallback(() => setExpanded(!expanded), [expanded, setExpanded]);

  const indented = depth < maxIndentationDepth;
  if (!items.length && !hasMore && !hasError) return null;

  return (
    <div
      className={styles.replies}
      data-thread-lines={indented ? "true" : undefined}
      data-thread-expanded={expanded ? "true" : "false"}
    >
      {items.length > 0 && (
        <ReplyControlRow control="toggle">
          <button type="button" className={styles.toggle} aria-expanded={expanded} onClick={toggle}>
            {expanded ? "Hide" : "View"} {directReplyCount}{" "}
            {directReplyCount === 1 ? "reply" : "replies"}
          </button>
        </ReplyControlRow>
      )}
      <div
        className={styles.repliesBody}
        data-thread-body=""
        hidden={!expanded}
        aria-busy={isFetching}
      >
        <ul>
          {items.map((node) => (
            <ThreadNode
              key={idOf(node)}
              node={node}
              depth={depth + 1}
              active={active && expanded}
              parentId={parentId}
            />
          ))}
        </ul>
        {(hasMore || hasError) && (
          <ReplyLoadMore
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
