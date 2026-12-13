import type { Viewer } from "@/core/types";

/**
 * A viewer for a test. By default it may do everything to its own comments, with no
 * limit, and nothing to other people's. A moderator may also edit and delete any.
 */
export function makeViewer({
  id = null,
  moderator = false,
  windowSeconds,
  permissions,
}: {
  id?: string | null;
  moderator?: boolean;
  /** Time allowed to edit or delete one's own comment, in seconds after posting. */
  windowSeconds?: number;
  permissions?: Partial<Viewer["permissions"]>;
} = {}): Viewer {
  return {
    id,
    permissions: {
      canComment: true,
      canReply: true,
      canEditOwn: true,
      canEditAny: moderator,
      canDeleteOwn: true,
      canDeleteAny: moderator,
      ...permissions,
    },
    ...(windowSeconds === undefined
      ? {}
      : { limits: { editOwnWithinSeconds: windowSeconds, deleteOwnWithinSeconds: windowSeconds } }),
  };
}
