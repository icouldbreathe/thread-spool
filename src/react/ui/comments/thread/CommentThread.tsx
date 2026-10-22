import styles from "./thread.module.css";
import { memo, useState } from "react";
import CommentCard from "../card/CommentCard";
import Replies from "./CommentReplies";
import type { CommentView } from "@/core/types";
import { useCommentActions } from "../../../client/context/CommentActionContext";

interface Props {
  view: CommentView;
  discussionId: string;
}

function CommentThread({ view, discussionId }: Props) {
  const { highlightedCommentId } = useCommentActions();
  const [expanded, setExpanded] = useState(true);

  return (
    <li
      className={styles.thread}
    >
      <CommentCard
        view={view}
        isHighlighted={highlightedCommentId === view.comment.id}
        onToggleReplies={
          view.directReplyCount > 0 ? () => setExpanded(!expanded) : undefined
        }
      />
      {view.directReplyCount > 0 && (
        <Replies
          parentId={view.comment.id}
          discussionId={discussionId}
          totalReplies={view.directReplyCount}
          expanded={expanded}
          setExpanded={setExpanded}
        />
      )}
    </li>
  );
}

export default memo(CommentThread);
