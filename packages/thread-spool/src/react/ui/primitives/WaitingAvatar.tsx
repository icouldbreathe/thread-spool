import { joinClasses } from "../utils/classNames";
import IconSmile from "./icons/IconSmile";
import styles from "./primitives.module.css";

/** Decoration: the words beside it say the same. */
export function WaitingAvatar() {
  return (
    <span className={joinClasses(styles.avatar, styles.avatarFallback)} aria-hidden="true">
      <IconSmile eyesClassName={styles.blinkingEyes} />
    </span>
  );
}
