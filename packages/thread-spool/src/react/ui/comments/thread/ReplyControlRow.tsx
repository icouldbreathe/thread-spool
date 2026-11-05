import type { ReactNode } from "react";
import { ReplyControlBranch } from "./ThreadLines";
import styles from "./thread.module.css";

export function ReplyControlRow({
  children,
  drawLine,
  continues = false,
}: {
  children: ReactNode;
  drawLine: boolean;
  continues?: boolean;
}) {
  return (
    <div className={styles.controlRow}>
      {drawLine && <ReplyControlBranch continues={continues} />}
      {children}
    </div>
  );
}
