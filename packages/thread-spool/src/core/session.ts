/**
 * Minimal identity of the signed-in person, as the host's identity provider
 * describes them, for the three-state authentication UI (authenticated /
 * anonymous allowed / authentication required) described in
 * docs/development/reference/integration.md#authentication.
 *
 * This user controls only the UI affordances for logging in. What the person may
 * do in a discussion is the comment backend's answer, fetched through the adapter
 * via `Viewer`.
 */
export interface ThreadSpoolUser {
  displayName: string;
  avatarUrl?: string;
}

export interface ThreadSpoolSession {
  /** Changes whenever the host session changes (sign-in, sign-out, refresh). */
  sessionKey: string | null;
  /** The signed-in user, or null for an anonymous visitor. */
  user: ThreadSpoolUser | null;
  /** Invoked when the visitor requests to sign in. The host owns the auth flow. */
  onSignIn?: () => void | Promise<void>;
  /** Invoked when the visitor requests to sign out. The host owns the auth flow. */
  onSignOut?: () => void | Promise<void>;
}
