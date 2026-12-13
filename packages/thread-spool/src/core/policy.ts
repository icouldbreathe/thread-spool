import type { ViewerCommentPolicy } from "./models/viewerPolicy";

export interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
}

/** What decides who may change a comment. Any `Comment` has it. */
interface AffordanceSubject {
  author: { type: "guest" } | { type: "authenticated"; id: string };
  timestamps: { createdAt: string };
}

/**
 * Which of edit and delete a viewer may be offered. The discussion uses it to show controls,
 * and a server can use it to apply the same rule to the writes it receives.
 */
export function getCommentAffordances(
  comment: AffordanceSubject,
  policy: ViewerCommentPolicy | undefined,
  now: Date = new Date(),
): CommentAffordances {
  if (!policy) {
    return { canEdit: false, canDelete: false };
  }

  const isAuthor = comment.author.type === "authenticated" && comment.author.id === policy.viewerId;

  let withinEditWindow = false;
  if (isAuthor) {
    const createdAt = new Date(comment.timestamps.createdAt).getTime();
    const ageSeconds = (now.getTime() - createdAt) / 1000;
    withinEditWindow = ageSeconds <= policy.editWindowSeconds;
  }

  const canEdit = policy.canModerate || (isAuthor && withinEditWindow);
  const canDelete = policy.canModerate || (isAuthor && withinEditWindow);

  return { canEdit, canDelete };
}
