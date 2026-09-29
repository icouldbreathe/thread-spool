import { memo, useState } from "react";
import CommentCard from "./CommentCard";
import Replies from "./CommentReplies";
import type { CommentView } from "@/core/types";
import { useCommentActions } from "../../client/context/CommentActionContext";

interface Props {
  view: CommentView;
  discussionId: string;
  isReloading: boolean;
}

function CommentThread({ view, discussionId, isReloading }: Props) {
  const { highlightedCommentId } = useCommentActions();
  const [expanded, setExpanded] = useState(true);

  return (
    <li
      className={`thread-group mt-4 transition-opacity duration-200 ${isReloading ? "opacity-50" : "opacity-100"}`}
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
