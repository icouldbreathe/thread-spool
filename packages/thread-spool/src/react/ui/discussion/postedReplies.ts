import type { Comment } from "@/core/models/comment";
import type { CommentNode } from "@/core/models/commentTree";

/**
 * The replies this discussion has just posted, by the ID of the comment each
 * answers. A refetch does not always bring a new reply into view, so the
 * discussion keeps it until the replies shown include it. Each is the comment the
 * adapter returned, drawn as a comment with no replies of its own.
 */
export type PostedReplies = ReadonlyMap<string, readonly CommentNode[]>;

export const noPostedReplies: PostedReplies = new Map();

function nodeFor(comment: Comment): CommentNode {
  return { kind: "comment", view: { comment, directReplyCount: 0 }, replies: null };
}

function idOf(node: CommentNode): string {
  return node.kind === "comment" ? node.view.comment.id : node.id;
}

/** Keeps a reply under its parent. One already kept stays where it is. */
export function addPostedReply(
  posted: PostedReplies,
  parentId: string,
  comment: Comment,
): PostedReplies {
  const kept = posted.get(parentId) ?? [];
  if (kept.some((node) => idOf(node) === comment.id)) return posted;
  return new Map(posted).set(parentId, [...kept, nodeFor(comment)]);
}

/** Replaces a kept reply with the comment an update returned, keeping its place. */
export function updatePostedReply(posted: PostedReplies, comment: Comment): PostedReplies {
  let changed = false;
  const next = new Map<string, readonly CommentNode[]>();
  for (const [parentId, kept] of posted) {
    next.set(
      parentId,
      kept.map((node) => {
        if (node.kind !== "comment" || node.view.comment.id !== comment.id) return node;
        changed = true;
        return { ...node, view: { ...node.view, comment } };
      }),
    );
  }
  return changed ? next : posted;
}

/** Forgets a deleted reply, and any replies kept under it. */
export function removePostedReply(posted: PostedReplies, id: string): PostedReplies {
  let changed = posted.has(id);
  const next = new Map<string, readonly CommentNode[]>();
  for (const [parentId, kept] of posted) {
    if (parentId === id) continue;
    const remaining = kept.filter((node) => idOf(node) !== id);
    if (remaining.length !== kept.length) changed = true;
    if (remaining.length > 0) next.set(parentId, remaining);
  }
  return changed ? next : posted;
}
