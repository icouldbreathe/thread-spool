import type { CSSProperties } from "react";

export const UI_MOTION = {
  /** Delay before scroll work, so the newly rendered page has laid out. */
  scrollSettle: 300,
  highlight: 400,
  highlightDwell: 2000,
} as const;

export type PrivateStyle = CSSProperties & { [name: `--_thread-spool-${string}`]: string | number };

export const motionStyle: PrivateStyle = {
  "--_thread-spool-highlight-duration": `${UI_MOTION.highlight}ms`,
};

/** Read only from interaction handlers, never during render or module setup. */
export function shouldReduceMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
}
