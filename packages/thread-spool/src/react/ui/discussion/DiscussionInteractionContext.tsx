/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from "react";
import type { Comment, CommentView } from "@/core/models/comment";

export type ActiveInlineForm = {
  type: "reply" | "edit";
  commentId: string;
  instanceId: number;
} | null;

export interface DiscussionInteractionContextValue {
  activeInlineForm: ActiveInlineForm;
  openReply: (commentId: string) => void;
  openEdit: (commentId: string) => void;
  /** Only closes when expected is still the exact active selection object. */
  closeInlineForm: (expected: ActiveInlineForm) => void;
  highlightedCommentId: string | null;
  onCommentCreated: (comment?: CommentView | Comment) => void;
}

const DiscussionInteractionContext = createContext<DiscussionInteractionContextValue | undefined>(
  undefined,
);

export const DiscussionInteractionProvider = DiscussionInteractionContext.Provider;

export function useDiscussionInteractions() {
  const value = useContext(DiscussionInteractionContext);
  if (!value) {
    throw new Error(
      "useDiscussionInteractions must be used within a DiscussionInteractionProvider",
    );
  }
  return value;
}
