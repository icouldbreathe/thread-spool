import { memo, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { CommentNode } from "@/core/models/commentTree";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import CommentCard from "../card/CommentCard";
import { LineRow, type LineDraw } from "./LineRow";
import Replies from "./Replies";
import styles from "./thread.module.css";

interface Props {
  node: CommentNode;
  depth: number;
  active: boolean;
  /** Null for a root. */
  draw?: LineDraw | null;
  /** The parent list's action. */
  parentLineAction?: RefObject<(() => void) | null>;
}

function ThreadNode({ node, depth, active, draw = null, parentLineAction }: Props) {
  const { highlightedCommentId, onHighlightShown, onHighlightEnd, postedReplies } =
    useDiscussionInteractions();
  const { maxReplyDepth } = useThreadSpoolConfig();
  const { classNames } = usePresentation();
  const [expanded, setExpanded] = useState(true);
  // The list publishes its action here for the card above it.
  const lineAction = useRef<(() => void) | null>(null);
  const id = node.kind === "comment" ? node.view.comment.id : node.id;
  const count = node.kind === "comment" ? node.view.directReplyCount : node.directReplyCount;
  const canDescend = maxReplyDepth === null || depth < maxReplyDepth;
  const hasReplies =
    count > 0 ||
    (node.replies?.items.length ?? 0) > 0 ||
    node.replies?.continuation != null ||
    postedReplies.has(id);
  const isHighlighted = highlightedCommentId === id;
  useEffect(() => {
    if (isHighlighted) onHighlightShown(id);
  }, [isHighlighted, onHighlightShown, id]);
  const endHighlight = useCallback(() => onHighlightEnd(id), [onHighlightEnd, id]);
  const mismatch = !canDescend && hasReplies;
  const warned = useRef(false);
  useEffect(() => {
    if (mismatch && !warned.current) {
      warned.current = true;
      console.warn(`ThreadSpool: replies beyond maxReplyDepth at ${id}`);
    }
  }, [mismatch, id]);

  return (
    <LineRow
      as="li"
      draw={draw}
      action={parentLineAction}
      className={joinClasses(
        depth === 0 ? styles.thread : styles.reply,
        depth > 0 ? "thread-spool-reply" : undefined,
        depth > 0 ? classNames.reply : undefined,
      )}
      data-depth={depth}
      data-thread-node={id}
    >
      <CommentCard
        node={node}
        canReply={canDescend}
        isHighlighted={isHighlighted}
        onHighlightEnd={endHighlight}
        lineAction={canDescend && hasReplies ? lineAction : undefined}
      />
      {canDescend && hasReplies && (
        <Replies
          parentId={id}
          preview={node.replies}
          directReplyCount={count}
          depth={depth}
          active={active}
          expanded={expanded}
          setExpanded={setExpanded}
          lineActionRef={lineAction}
        />
      )}
    </LineRow>
  );
}
export default memo(ThreadNode);
