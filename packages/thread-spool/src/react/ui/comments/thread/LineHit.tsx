import type { RefObject } from "react";
import styles from "./thread.module.css";

interface Props {
  /** Read from a ref: rows are memoized, and the list recomputes the action. */
  action?: RefObject<(() => void) | null>;
}

/** The pointer target for one row's line; the drawing is CSS and receives no events. */
export function LineHit({ action }: Props) {
  return (
    <span
      className={styles.lineHit}
      data-thread-line-hit=""
      aria-hidden="true"
      onClick={() => action?.current?.()}
    />
  );
}
