import { useCallback, useLayoutEffect, type RefObject } from "react";
import type { CommentNode, ReplySlice } from "@/core/models/commentTree";
import { useReplies } from "../../../client/hooks/useReplies";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { getErrorMessage } from "../../feedback/errorMessages";
import ThreadNode from "./ThreadNode";
import type { LineDraw } from "./LineRow";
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
  /** Where this list publishes its action, for the card above it. */
  lineActionRef?: RefObject<(() => void) | null>;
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
  lineActionRef,
}: Props) {
  const { maxIndentationDepth } = useThreadSpoolConfig();
  const { items, hasMore, isFetching, hasError, error, reveal, retry } = useReplies({
    parentId,
    preview,
    directReplyCount,
    active: active && expanded,
  });

  const toggle = useCallback(() => setExpanded(!expanded), [expanded, setExpanded]);
  // With nothing loaded there is nothing to hide, so the line loads instead.
  const lineAction =
    items.length > 0
      ? toggle
      : hasError
        ? () => void retry()
        : hasMore
          ? () => void reveal()
          : toggle;

  // No dependency array: the action changes as replies load.
  useLayoutEffect(() => {
    if (lineActionRef) lineActionRef.current = lineAction;
  });

  const indented = depth < maxIndentationDepth;
  if (!items.length && !hasMore && !hasError) return null;

  // The toggle is intermediate while expanded, and the endpoint while collapsed.
  const closesWithLoadMore = hasMore || hasError;
  const rowDraw = (last: boolean): LineDraw | null =>
    indented ? (last && !closesWithLoadMore ? "elbow" : "stem elbow") : null;

  return (
    <div className={styles.replies} data-thread-lines={indented ? "true" : undefined}>
      {items.length > 0 && (
        <ReplyControlRow
          control="toggle"
          draw={indented ? (expanded ? "stem" : "elbow") : null}
          lineAction={lineActionRef}
        >
          <button type="button" className={styles.toggle} aria-expanded={expanded} onClick={toggle}>
            {expanded ? "Hide" : "View"} {directReplyCount}{" "}
            {directReplyCount === 1 ? "reply" : "replies"}
          </button>
        </ReplyControlRow>
      )}
      <div className={styles.repliesBody} hidden={!expanded} aria-busy={isFetching}>
        <ul>
          {items.map((node, index) => (
            <ThreadNode
              key={idOf(node)}
              node={node}
              depth={depth + 1}
              active={active && expanded}
              draw={rowDraw(index === items.length - 1)}
              parentLineAction={lineActionRef}
            />
          ))}
        </ul>
        {closesWithLoadMore && (
          <ReplyLoadMore
            draw={indented ? "elbow" : null}
            lineAction={lineActionRef}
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
