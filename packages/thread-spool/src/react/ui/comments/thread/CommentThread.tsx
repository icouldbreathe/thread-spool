import { memo, useEffect, useRef, useState } from "react";
import type { CommentNode } from "@/core/types";
import { useCommentActions } from "../../../client/context/CommentActionContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolContext";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import CommentCard from "../card/CommentCard";
import Replies from "./CommentReplies";
import { ReplyThreadBranch } from "./ThreadLines";
import styles from "./thread.module.css";

interface Props {
  node: CommentNode;
  depth: number;
  active: boolean;
  isLast?: boolean;
}
function CommentThread({ node, depth, active, isLast = false }: Props) {
  const { highlightedCommentId } = useCommentActions();
  const { maxReplyDepth, maxIndentationDepth } = useThreadSpoolConfig();
  const { classNames } = usePresentation();
  const [expanded, setExpanded] = useState(true);
  const id = node.kind === "comment" ? node.view.comment.id : node.id;
  const count = node.kind === "comment" ? node.view.directReplyCount : node.directReplyCount;
  const canDescend = maxReplyDepth === null || depth < maxReplyDepth;
  const mismatch =
    !canDescend &&
    (count > 0 || (node.replies?.items.length ?? 0) > 0 || node.replies?.continuation != null);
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
      {node.kind === "comment" ? (
        <CommentCard
          view={node.view}
          canReply={canDescend}
          isHighlighted={highlightedCommentId === id}
          onToggleReplies={canDescend ? () => setExpanded((value) => !value) : undefined}
        />
      ) : (
        <div className="thread-spool-comment">
          <p>Deleted comment</p>
        </div>
      )}
      {canDescend && (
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
export default memo(CommentThread);
