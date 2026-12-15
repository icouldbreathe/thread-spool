/** Throws during render so a comment's error box can be inspected. */
export function CrashingContent(): never {
  throw new Error("Fixture comment content crashed while rendering the discussion.");
}
