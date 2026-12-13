import { useState, useEffect } from "react";
import { getCommentAffordances, nextAffordanceExpiry } from "@/core/policy";
import type { Comment } from "@/core/models/comment";
import type { Viewer } from "@/core/models/viewer";
import type { CommentAffordances } from "@/core/policy";

const MAX_TIMEOUT_DELAY = 2_147_483_647;

export function useCommentAffordances(
  comment: Comment,
  viewer: Viewer | undefined,
): CommentAffordances {
  const [, setTick] = useState(0);

  const affordances = getCommentAffordances(comment, viewer);

  useEffect(() => {
    const nextExpiry = nextAffordanceExpiry(comment, viewer);
    if (nextExpiry === null) {
      return;
    }
    const expiryTime: number = nextExpiry;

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
  }, [comment, viewer, affordances.canEdit, affordances.canDelete]);

  return affordances;
}
