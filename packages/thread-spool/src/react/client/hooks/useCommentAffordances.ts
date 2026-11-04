import { useState, useEffect } from "react";
import { getCommentAffordances } from "@/core/policy";
import type { Comment } from "@/core/models/comment";
import type { ViewerCommentPolicy } from "@/core/models/viewerPolicy";
import type { CommentAffordances } from "@/core/policy";

export function useCommentAffordances(
  comment: Comment,
  policy: ViewerCommentPolicy | undefined,
): CommentAffordances {
  const [, setTick] = useState(0);

  const affordances = getCommentAffordances(comment, policy);

  useEffect(() => {
    if (!affordances.canEdit || !policy || policy.canModerate) {
      return;
    }

    const now = Date.now();
    const createdAt = new Date(comment.timestamps.createdAt).getTime();
    const expiryTime = createdAt + policy.editWindowSeconds * 1000;
    const timeUntilExpiry = expiryTime - now;

    // Core policy includes the exact expiry millisecond. The effect may run
    // after that deadline even if the render still allowed owner actions.
    const timer = setTimeout(
      () => {
        setTick((t) => t + 1);
      },
      Math.max(0, timeUntilExpiry + 1),
    );
    return () => clearTimeout(timer);
  }, [comment, policy, affordances.canEdit]);

  return affordances;
}
