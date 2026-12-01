/** Throws during render so the discussion's error boundary can be inspected. */
export function CrashingContent(): never {
  throw new Error("Fixture comment content crashed while rendering the discussion.");
}
