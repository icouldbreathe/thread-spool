/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from "react";
import type { Comment } from "@/core/models/comment";
import type { PostedReplies } from "./postedReplies";

export interface DiscussionInteractionContextValue {
  highlightedCommentId: string | null;
  /**
   * A comment has been saved. `id` and `comment` are null where the adapter's result
   * could not be read, so the comment is neither highlighted nor shown ahead of the refetch.
   */
  onCommentCreated: (created: {
    id: string | null;
    comment: Comment | null;
    parentId: string | null;
    /** The name a guest posted under, to fill in the discussion's other forms. */
    guestName?: string;
  }) => void;
  /** The name a guest last posted under in this discussion. Forms start from it. */
  guestName?: string;
  /** The replies posted in this discussion that the replies shown may not include yet. */
  postedReplies: PostedReplies;
  /** A comment has been edited. Its saved text replaces a kept reply's. */
  onCommentUpdated: (comment: Comment) => void;
  /** A comment has been deleted. A kept reply is forgotten. */
  onCommentDeleted: (id: string) => void;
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
