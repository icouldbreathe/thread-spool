import type { Comment } from "./models/comment";
import type { ViewerCommentPolicy } from "./models/viewerPolicy";

export interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
}

export interface DiscussionAuthorIdentity {
  provider: string;
  id: string;
}

export function getCommentAffordances(
  comment: Comment,
  policy: ViewerCommentPolicy | undefined,
  now: Date = new Date(),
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
