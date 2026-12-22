import { memo, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { nodeId } from "@/core/utils/commentNode";
import type { CommentNode } from "@/core/models/commentTree";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";
import ErrorMessage from "../../feedback/ErrorMessage";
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
  parentLineAction?: RefObject<(() => void) | null>;
}

/** The row's own classes, shared by a node and the box that stands in for one. */
function useRowClassName(depth: number): string {
  const { classNames } = usePresentation();
  return joinClasses(
    depth === 0 ? styles.thread : styles.reply,
    depth > 0 ? "thread-spool-reply" : undefined,
    depth > 0 ? classNames.reply : undefined,
  );
}

function ThreadNodeContent({ node, depth, active, draw = null, parentLineAction }: Props) {
  const { highlightedCommentId, onHighlightShown, onHighlightEnd, postedReplies } =
    useDiscussionInteractions();
  const { maxReplyDepth } = useThreadSpoolConfig();
  const className = useRowClassName(depth);
  const [expanded, setExpanded] = useState(true);
  // The list publishes its action here for the card above it.
  const lineAction = useRef<(() => void) | null>(null);

  const id = nodeId(node);
  const count = node.view.directReplyCount;

  // A reply posted here opens replies that the reader had hidden, so that they see it.
  const postedCount = postedReplies.get(id)?.length ?? 0;
  const [lastPostedCount, setLastPostedCount] = useState(postedCount);
  if (postedCount !== lastPostedCount) {
    setLastPostedCount(postedCount);
    if (postedCount > lastPostedCount) setExpanded(true);
  }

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
      className={className}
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

/** Keeps the thread's lines running past a node that could not be drawn. */
function UnshownNode({ depth, draw = null, parentLineAction }: Props) {
  const className = useRowClassName(depth);
  return (
    // A row of the thread like any node, so hovering its line lights the parent's.
    <LineRow
      as="li"
      draw={draw}
      action={parentLineAction}
      className={className}
      data-depth={depth}
      data-thread-node=""
    >
      <div className={styles.unshown}>
        <ErrorMessage message="This comment couldn’t be displayed." className={styles.unshownBox} />
      </div>
    </LineRow>
  );
}

function ThreadNode(props: Props) {
  return (
    <ErrorBoundary
      fallback={<UnshownNode {...props} />}
      resetKeys={[props.node]}
      onError={(error) => console.error("ThreadSpool: a comment could not be displayed:", error)}
    >
      <ThreadNodeContent {...props} />
    </ErrorBoundary>
  );
}

export default memo(ThreadNode);
