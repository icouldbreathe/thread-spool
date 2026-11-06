import { memo, useEffect, useRef, useState } from "react";
import type { CommentNode } from "@/core/models/commentTree";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import CommentCard from "../card/CommentCard";
import Replies from "./Replies";
import { ReplyThreadBranch } from "./ThreadLines";
import styles from "./thread.module.css";

interface Props {
  node: CommentNode;
  depth: number;
  active: boolean;
  isLast?: boolean;
}

function ThreadNode({ node, depth, active, isLast = false }: Props) {
  const { highlightedCommentId } = useDiscussionInteractions();
  const { maxReplyDepth, maxIndentationDepth } = useThreadSpoolConfig();
  const { classNames } = usePresentation();
  const [expanded, setExpanded] = useState(true);
  const id = node.kind === "comment" ? node.view.comment.id : node.id;
  const count = node.kind === "comment" ? node.view.directReplyCount : node.directReplyCount;
  const canDescend = maxReplyDepth === null || depth < maxReplyDepth;
  const hasReplies =
    count > 0 || (node.replies?.items.length ?? 0) > 0 || node.replies?.continuation != null;
  const mismatch = !canDescend && hasReplies;
  const warned = useRef(false);
  useEffect(() => {
    if (mismatch && !warned.current) {
      warned.current = true;
      console.warn(`ThreadSpool: replies beyond maxReplyDepth at ${id}`);
    }
  }, [mismatch, id]);

  return (
    <li
      className={joinClasses(
        depth === 0 ? styles.thread : styles.reply,
        depth > 0 ? "thread-spool-reply" : undefined,
        depth > 0 ? classNames.reply : undefined,
      )}
      data-depth={depth}
    >
      {depth > 0 && depth <= maxIndentationDepth && (
        <ReplyThreadBranch isLast={isLast} onClick={() => setExpanded((value) => !value)} />
      )}
      <CommentCard
        node={node}
        canReply={canDescend}
        isHighlighted={highlightedCommentId === id}
        onToggleReplies={canDescend ? () => setExpanded((value) => !value) : undefined}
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
        />
      )}
    </li>
  );
}
export default memo(ThreadNode);
