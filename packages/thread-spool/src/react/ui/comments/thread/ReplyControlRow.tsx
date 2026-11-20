import type { ReactNode, RefObject } from "react";
import { LineRow, type LineDraw } from "./LineRow";
import styles from "./thread.module.css";

export function ReplyControlRow({
  children,
  control = "toggle",
  draw = null,
  lineAction,
}: {
  children: ReactNode;
  control?: "toggle" | "more";
  /** Null when nothing draws. */
  draw?: LineDraw | null;
  /** The owning list's action. */
  lineAction?: RefObject<(() => void) | null>;
}) {
  return (
    <LineRow
      as="div"
      draw={draw}
      action={lineAction}
      className={styles.controlRow}
      data-thread-control={control}
    >
      {children}
    </LineRow>
  );
}
