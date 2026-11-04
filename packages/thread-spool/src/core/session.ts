/**
 * Minimal viewer identity the host supplies for the three-state
 * authentication UI (authenticated / anonymous allowed / authentication
 * required) described in docs/development/reference/integration.md#authentication.
 *
 * This viewer object controls only the UI affordances for logging in.
 * Session policy, edit windows, and moderation capability are fetched
 * through the adapter via `ViewerCommentPolicy`.
 */
export interface ThreadSpoolViewer {
  displayName: string;
  avatarUrl?: string;
}
