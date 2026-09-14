import { createContext, useContext } from "react";
import type { Comment } from "../utils/types";

export type ActiveAction = {
  type: "reply" | "edit";
  commentId: string;
} | null;

interface CommentActionContextProps {
  postId: string;
  onNewComment: (newComment?: Comment) => void;
  onEditSuccess?: (parentId?: string, updatedComment?: Comment) => void;
  onDeleteSuccess?: (parentId?: string, commentId?: string) => void;
  replyTo?: { id: string; name: string } | null;
  setReplyTo?: (replyTo: { id: string; name: string } | null) => void;
  activeAction: ActiveAction;
  setActiveAction: (action: ActiveAction) => void;
  highlightedCommentId: string | null;
}

const CommentActionContext = createContext<
  CommentActionContextProps | undefined
>(undefined);

export const CommentActionProvider = CommentActionContext.Provider;

export function useCommentActions() {
  const ctx = useContext(CommentActionContext);
  if (!ctx) {
    throw new Error(
      "useCommentActions must be used within a CommentActionProvider"
    );
  }
  return ctx;
}
