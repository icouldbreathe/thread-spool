import { joinClasses } from "../utils/classNames";
import IconSmile from "./icons/IconSmile";
import styles from "./primitives.module.css";

/**
 * The avatar of nobody yet: a face on the library's own avatar tile, waiting where
 * the first comment's will be. It fills the box its owner gives it, and is
 * decoration beside words that say the same.
 */
export function WaitingAvatar() {
  return (
    <span className={joinClasses(styles.avatar, styles.avatarFallback)} aria-hidden="true">
      <IconSmile eyesClassName={styles.blinkingEyes} />
    </span>
  );
}
