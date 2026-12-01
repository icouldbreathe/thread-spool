import type { CSSProperties } from "react";

export const UI_MOTION = {
  /**
   * A new comment's highlight lifetime: the tint arrives, holds and fades within
   * it, so the attribute is removed once the comment has already settled.
   */
  highlightDwell: 2000,
} as const;

export type PrivateStyle = CSSProperties & { [name: `--_thread-spool-${string}`]: string | number };

export const motionStyle: PrivateStyle = {
  "--_thread-spool-highlight-duration": `${UI_MOTION.highlightDwell}ms`,
};

/** Read only from interaction handlers, never during render or module setup. */
export function shouldReduceMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}
