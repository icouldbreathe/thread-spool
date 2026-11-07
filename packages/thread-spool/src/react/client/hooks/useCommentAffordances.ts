import { useState, useEffect } from "react";
import { getCommentAffordances } from "@/core/policy";
import type { Comment } from "@/core/models/comment";
import type { ViewerCommentPolicy } from "@/core/models/viewerPolicy";
import type { CommentAffordances } from "@/core/policy";

const MAX_TIMEOUT_DELAY = 2_147_483_647;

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

    const createdAt = new Date(comment.timestamps.createdAt).getTime();
    const expiryTime = createdAt + policy.editWindowSeconds * 1000;

    // Core policy includes the exact expiry millisecond. The effect may run
    // after that deadline even if the render still allowed owner actions.
    let timer: ReturnType<typeof setTimeout>;
    function scheduleExpiry() {
      const delay = Math.min(MAX_TIMEOUT_DELAY, Math.max(0, expiryTime - Date.now() + 1));
      timer = setTimeout(() => {
        if (Date.now() > expiryTime) setTick((t) => t + 1);
        else scheduleExpiry();
      }, delay);
    }
    scheduleExpiry();
    return () => clearTimeout(timer);
  }, [comment, policy, affordances.canEdit]);

  return affordances;
}
