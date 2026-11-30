/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from "react";
import type { Comment, CommentView } from "@/core/models/comment";

export interface DiscussionInteractionContextValue {
  highlightedCommentId: string | null;
  onCommentCreated: (comment?: CommentView | Comment) => void;
  /** What a screen reader hears once a new comment is on screen. */
  announcement?: string | null;
  /** A highlighted comment reports that it is on screen, which starts its dwell. */
  onHighlightShown: (id: string) => void;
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
