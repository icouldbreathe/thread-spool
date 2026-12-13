import type { Viewer } from "./models/viewer";

export interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
  canReply: boolean;
}

/** What decides who may change a comment. Any `Comment` has it. */
interface AffordanceSubject {
  author: { type: "guest" } | { type: "authenticated"; id: string };
  timestamps: { createdAt: string };
}

function isAuthor(comment: AffordanceSubject, viewer: Viewer): boolean {
  return comment.author.type === "authenticated" && comment.author.id === viewer.id;
}

function ageSeconds(comment: AffordanceSubject, now: Date): number {
  return (now.getTime() - new Date(comment.timestamps.createdAt).getTime()) / 1000;
}

/**
 * Which of edit, delete and reply a viewer may be offered. The discussion uses it to show
 * controls, and a server can use it to apply the same rule to the writes it receives.
 *
 * Without a viewer, as while it loads or when it failed to load, reply is offered and
 * edit and delete are not: the backend refuses what the viewer may not do.
 */
export function getCommentAffordances(
  comment: AffordanceSubject,
  viewer: Viewer | undefined,
  now: Date = new Date(),
): CommentAffordances {
  if (!viewer) {
    return { canEdit: false, canDelete: false, canReply: true };
  }

  const { permissions, limits } = viewer;
  const own = isAuthor(comment, viewer);
  const age = ageSeconds(comment, now);
  const within = (limit: number | undefined) => limit === undefined || age <= limit;

  return {
    canEdit:
      permissions.canEditAny ||
      (own && permissions.canEditOwn && within(limits?.editOwnWithinSeconds)),
    canDelete:
      permissions.canDeleteAny ||
      (own && permissions.canDeleteOwn && within(limits?.deleteOwnWithinSeconds)),
    canReply: permissions.canReply,
  };
}

/**
 * When the next own-permission limit that now allows this comment's author runs out,
 * as a time in ms, or null when nothing will expire. A limit that "any" permission
 * overrides never expires the control.
 */
export function nextAffordanceExpiry(
  comment: AffordanceSubject,
  viewer: Viewer | undefined,
  now: Date = new Date(),
): number | null {
  if (!viewer || !isAuthor(comment, viewer)) return null;

  const { permissions, limits } = viewer;
  const { canEdit, canDelete } = getCommentAffordances(comment, viewer, now);
  const createdAt = new Date(comment.timestamps.createdAt).getTime();
  const expiries: number[] = [];
  if (canEdit && !permissions.canEditAny && limits?.editOwnWithinSeconds !== undefined) {
    expiries.push(createdAt + limits.editOwnWithinSeconds * 1000);
  }
  if (canDelete && !permissions.canDeleteAny && limits?.deleteOwnWithinSeconds !== undefined) {
    expiries.push(createdAt + limits.deleteOwnWithinSeconds * 1000);
  }
  return expiries.length ? Math.min(...expiries) : null;
}
