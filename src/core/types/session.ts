/**
 * Minimal viewer identity the host supplies for the three-state
 * authentication UI (authenticated / anonymous allowed / authentication
 * required) described in docs/architecture/target-library.md.
 *
 * This is a stage-3 interim shape. Strategic refactor 4 replaces it with a
 * session-scoped `ViewerCommentPolicy` fetched through `ThreadSpoolAdapter`, which
 * also supplies moderation capability and the server's edit window.
 */
export interface ThreadSpoolViewer {
  displayName: string;
  avatarUrl?: string;
  /**
   * Interim client-side ownership hint compared against `Comment.username`.
   * This is not an authorization mechanism; the backend remains
   * authoritative for every mutation.
   */
  username?: string;
}
