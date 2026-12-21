/**
 * Why a form is locked. A form with `guests-off` was never usable; one with `signed-out` was
 * open when the reader signed out.
 */
export type FormLock =
  | "discussion-locked"
  | "guests-off"
  | "cannot-comment"
  | "cannot-reply"
  | "signed-out"
  | "not-permitted";

const messages: Record<FormLock, string> = {
  "discussion-locked": "This discussion is locked",
  "guests-off": "Sign in to post",
  "cannot-comment": "You can’t comment in this discussion",
  "cannot-reply": "You can’t reply in this discussion",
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
