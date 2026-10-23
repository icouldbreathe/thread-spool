import { useState, useEffect } from "react";
import { getCommentAffordances } from "@/core/policy";
import type { Comment, ViewerCommentPolicy, CommentAffordances } from "@/core/types";

export function useCommentAffordances(
  comment: Comment,
  policy: ViewerCommentPolicy | undefined
): CommentAffordances {
  const [, setTick] = useState(0);

  const affordances = getCommentAffordances(comment, policy);

  useEffect(() => {
    if (!affordances.canEdit || !policy || policy.canModerate || !policy.editWindowSeconds) {
      return;
    }

    const now = Date.now();
    const createdAt = new Date(comment.timestamps.createdAt).getTime();
    const expiryTime = createdAt + policy.editWindowSeconds * 1000;
    const timeUntilExpiry = expiryTime - now;

    if (timeUntilExpiry > 0) {
      const timer = setTimeout(() => {
        setTick(t => t + 1);
      }, timeUntilExpiry);
      return () => clearTimeout(timer);
    }
  }, [comment, policy, affordances.canEdit]);

  return affordances;
}
