/**
 * The signed-in person. It only sets what the sign-in controls show: permissions come from the
 * adapter's `getViewer`.
 */
export interface ThreadSpoolUser {
  displayName: string;
  avatarUrl?: string;
}

export interface ThreadSpoolSession {
  /** Change it on sign-in, sign-out, refresh or a change of permissions. */
  sessionKey: string | null;
  /** The signed-in user, or null for an anonymous visitor. */
  user: ThreadSpoolUser | null;
  /** Called when the visitor asks to sign in. Without it, no sign-in button shows. */
  onSignIn?: () => void | Promise<void>;
  /** Called when the visitor asks to sign out. Without it, no sign-out button shows. */
  onSignOut?: () => void | Promise<void>;
}
