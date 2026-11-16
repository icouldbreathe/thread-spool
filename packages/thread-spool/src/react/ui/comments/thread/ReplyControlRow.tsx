import type { ReactNode } from "react";
import styles from "./thread.module.css";

export function ReplyControlRow({
  children,
  control = "toggle",
}: {
  children: ReactNode;
  control?: "toggle" | "more";
}) {
  return (
    <div className={styles.controlRow} data-thread-control={control}>
      {children}
    </div>
  );
}
