import styles from "./comments.module.css";
import controls from "../primitives/primitives.module.css";
import { memo } from "react";
import { CardSkeleton } from "./card/CardSkeleton";

interface Props {
  /** How many skeleton cards to draw. Defaults to 1. */
  count?: number;
  /** Draw the sort button's block above the rows, where the feed will show one. */
  showSort?: boolean;
}

function CommentsLoading({ count = 1, showSort = false }: Props) {
  return (
    <div className={styles.loadingEntry} role="status">
      <span className={controls.visuallyHidden}>Loading comments</span>
      {showSort && <div className={styles.sort} aria-hidden="true" />}
      <ul aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={styles.skeleton}>
            <CardSkeleton index={i} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export default memo(CommentsLoading);
