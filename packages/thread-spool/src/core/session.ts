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

export interface ThreadSpoolSession {
  /** Changes whenever the host session changes (sign-in, sign-out, refresh). */
  sessionKey: string | null;
  /** The signed-in viewer, or null for an anonymous visitor. */
  viewer: ThreadSpoolViewer | null;
  /** Invoked when the visitor requests to sign in. The host owns the auth flow. */
  onSignIn?: () => void | Promise<void>;
  /** Invoked when the visitor requests to sign out. The host owns the auth flow. */
  onSignOut?: () => void | Promise<void>;
}
