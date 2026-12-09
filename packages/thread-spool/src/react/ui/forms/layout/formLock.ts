/**
 * Why a form is locked. The card or the create-form hook works the reason out once, from
 * what it knows, and the layout turns it into a disabled writing line and a message. Nothing
 * else decides what a lock looks like or says.
 *
 * - `discussion-locked`: the discussion takes no new comments.
 * - `guests-off`: signed out where guests cannot post, so the form was never usable.
 * - `signed-out`: the reader signed out while the form was open.
 * - `not-permitted`: the reader may no longer do this, such as an edit past its window.
 */
export type FormLock = "discussion-locked" | "guests-off" | "signed-out" | "not-permitted";

const messages: Record<FormLock, string> = {
  "discussion-locked": "This discussion is locked",
  "guests-off": "Sign in to post",
  "signed-out": "You’re signed out. Sign in to continue, or cancel.",
  "not-permitted": "You can no longer change this comment. Cancel to close the form.",
};

export function lockMessage(lock: FormLock): string {
  return messages[lock];
}

/** The lock of a form the reader may not use, or undefined while they may. */
export function lockFor(permitted: boolean, signedIn: boolean): FormLock | undefined {
  if (permitted) return undefined;
  return signedIn ? "not-permitted" : "signed-out";
}
