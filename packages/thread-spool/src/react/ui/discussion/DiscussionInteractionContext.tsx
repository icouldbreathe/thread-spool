/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from "react";

export interface DiscussionInteractionContextValue {
  highlightedCommentId: string | null;
  onCommentCreated: (created: { id: string; parentId: string | null }) => void;
  /** What a screen reader hears once a new comment is on screen. */
  announcement?: string | null;
  /** A highlighted comment reports that it is on screen, which announces it. */
  onHighlightShown: (id: string) => void;
  /** A highlighted comment reports that its highlight animation has ended or been cancelled. */
  onHighlightEnd: (id: string) => void;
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
