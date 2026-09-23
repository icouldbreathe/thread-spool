import { memo, useState } from "react";
import CommentCard from "./CommentCard";
import Replies from "./CommentReplies";
import type { Comment } from "@/core/types";
import { useCommentActions } from "../../client/context/CommentActionContext";

interface Props {
  comment: Comment;
  postId: string;
  isReloading: boolean;
}

function CommentThread({ comment, postId, isReloading }: Props) {
  const { highlightedCommentId } = useCommentActions();
  const [expanded, setExpanded] = useState(true);

  return (
    <li
      className={`thread-group mt-4 transition-opacity duration-200 ${isReloading ? "opacity-50" : "opacity-100"}`}
    >
      <CommentCard
        comment={comment}
        isHighlighted={highlightedCommentId === comment.id}
        onToggleReplies={
          comment.replyCount > 0 ? () => setExpanded(!expanded) : undefined
        }
      />
      {comment.replyCount > 0 && (
        <Replies
          parentId={comment.id}
          postId={postId}
          totalReplies={comment.replyCount}
          expanded={expanded}
          setExpanded={setExpanded}
        />
      )}
    </li>
  );
}

export default memo(CommentThread);
