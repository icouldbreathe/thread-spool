export interface ThreadSpoolConfig {
  /** Whether an unauthenticated visitor may submit a comment with a name/email. */
  allowAnonymous: boolean;

  /** Maximum number of characters allowed in a comment. */
  maxCommentLength?: number;

  /** Maximum number of characters allowed in an anonymous display name. */
  maxDisplayNameLength?: number;

  /** Number of top-level comments to request per page. */
  commentsPerPage?: number;

  /** Number of replies to request per reply page. */
  repliesPerPage?: number;

  /**
   * Client-side display window for the Edit action.
   * The backend must still enforce edit authorization.
   */
  editWindowMinutes?: number;

  /**
   * Client-side display list for privileged users.
   * The backend must remain authoritative for permissions.
   */
  adminUsernames?: readonly string[];
}
