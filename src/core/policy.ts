import type { Comment, ViewerCommentPolicy, CommentAffordances } from "./types";

export function getCommentAffordances(
  comment: Comment,
  policy: ViewerCommentPolicy | undefined
): CommentAffordances {
  if (!policy) {
    return { canEdit: false, canDelete: false };
  }

  let isAuthor = false;
  if (comment.author.type === "authenticated" && policy.identity) {
    isAuthor =
      comment.author.identity.provider === policy.identity.provider &&
      comment.author.identity.id === policy.identity.id;
  }

  const canDelete = policy.canModerate || isAuthor;

  let canEdit = false;
  if (isAuthor) {
    const now = Date.now();
    const createdAt = new Date(comment.timestamps.createdAt).getTime();
    const ageSeconds = (now - createdAt) / 1000;
    canEdit = ageSeconds <= policy.editWindowSeconds;
  }

  return { canEdit, canDelete };
}
