import type { CommentCreateDraft } from "@icouldbreathe/thread-spool";

/*
 * The companion backend still speaks the contract from before ADR-0027 and
 * ADR-0028: authors carry `type`, a tombstone keeps its fields on the node, and
 * the viewer is a policy. These functions translate between the two, and the
 * adapter validates the result with the library's schemas.
 */

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function author(value: unknown): unknown {
  if (!isFields(value) || !("type" in value)) return value;
  const { type, ...rest } = value;
  return { kind: type, ...rest };
}

/** A comment view from the backend, with its author's `type` as `kind`. */
export function fromView(value: unknown): unknown {
  if (!isFields(value) || !isFields(value.comment)) return value;
  return { ...value, comment: { ...value.comment, author: author(value.comment.author) } };
}

function fromNode(value: unknown): unknown {
  if (!isFields(value)) return value;
  const replies = value.replies == null ? value.replies : fromItems(value.replies);
  if (value.kind === "tombstone") {
    const { id, parentId, directReplyCount } = value;
    return { kind: "tombstone", view: { tombstone: { id, parentId }, directReplyCount }, replies };
  }
  return { ...value, view: fromView(value.view), replies };
}

/** A root page or reply slice from the backend, translated node by node. */
export function fromItems(value: unknown): unknown {
  if (!isFields(value) || !Array.isArray(value.items)) return value;
  return { ...value, items: value.items.map(fromNode) };
}

/**
 * The backend's viewer policy as the library's viewer. The backend refuses guest
 * writes, a moderator may change any comment, and the edit window limits both
 * editing and deleting one's own.
 */
export function fromPolicy(value: unknown): unknown {
  if (!isFields(value) || !("viewerId" in value)) return value;
  const signedIn = typeof value.viewerId === "string";
  const moderator = value.canModerate === true;
  return {
    id: value.viewerId,
    permissions: {
      canComment: signedIn,
      canReply: signedIn,
      canEditOwn: signedIn,
      canEditAny: moderator,
      canDeleteOwn: signedIn,
      canDeleteAny: moderator,
    },
    limits: {
      editOwnWithinSeconds: value.editWindowSeconds,
      deleteOwnWithinSeconds: value.editWindowSeconds,
    },
  };
}

/** A create draft as the backend expects it, with the author it names. */
export function toDraft({ guestName, ...draft }: CommentCreateDraft) {
  return {
    ...draft,
    author:
      guestName === undefined
        ? { type: "authenticated" }
        : { type: "guest", displayName: guestName },
  };
}
