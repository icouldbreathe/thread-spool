/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from "react";
import type { Comment, CommentView } from "@/core/models/comment";
import type { DiscussionAuthorIdentity } from "@/core/policy";

export type ActiveAction = {
  type: "reply" | "edit";
  commentId: string;
} | null;

export interface CommentActionContextProps {
  discussionId: string;
  discussionAuthorIdentity?: DiscussionAuthorIdentity;
  onNewComment: (newComment?: CommentView | Comment) => void;
  onEditSuccess?: (parentId?: string, updatedComment?: CommentView | Comment) => void;
  onDeleteSuccess?: (parentId?: string, commentId?: string) => void;
  replyTo?: { id: string; name: string } | null;
  setReplyTo?: (replyTo: { id: string; name: string } | null) => void;
  activeAction: ActiveAction;
  setActiveAction: (action: ActiveAction) => void;
  highlightedCommentId: string | null;
}

const CommentActionContext = createContext<CommentActionContextProps | undefined>(undefined);

export const CommentActionProvider = CommentActionContext.Provider;

export function useCommentActions() {
  const ctx = useContext(CommentActionContext);
  if (!ctx) {
    throw new Error("useCommentActions must be used within a CommentActionProvider");
  }
  return ctx;
}

export function useDiscussionId(): string {
  return useCommentActions().discussionId;
}
