import styles from "./comments.module.css";
import controls from "../primitives/primitives.module.css";
import { joinClasses } from "../utils/classNames";
import LoadingIndicator from "../primitives/LoadingIndicator";
import { useEffect, useState, memo } from "react";
import { CardSkeleton } from "./card/CardSkeleton";

interface Props {
  /** Whether comments are loading. Unless it is immediate, the placeholder waits 500 ms and leaves when loading ends. */
  loading: boolean;
  /** How many skeleton cards to draw. Defaults to 1. */
  count?: number;
  /** Show the placeholder at once, not after 500 ms. Defaults to false. */
  immediate?: boolean;
  /** Skeleton cards, or the words "Loading comments" with the busy mark. Defaults to skeleton. */
  type?: "skeleton" | "text";
  /** Draw the sort button's block above the rows, where the feed will show one. */
  showSort?: boolean;
}

function CommentsLoading({
  loading,
  count = 1,
  immediate = false,
  type = "skeleton",
  showSort = false,
}: Props) {
  const [show, setShow] = useState(immediate);

  useEffect(() => {
    if (immediate) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShow(true);
      return;
    }

    if (!loading) {
      setShow(false);
      return;
    }

    const timer = setTimeout(() => setShow(true), 500);
    return () => clearTimeout(timer);
  }, [loading, immediate]);

  if (!show) return null;

  if (type === "text") {
    return (
      <div
        className={joinClasses(styles.loadingEntry, styles.text)}
        role="status"
        data-loading={loading}
      >
        <LoadingIndicator />
        <p>Loading comments</p>
      </div>
    );
  }

  return (
    <div className={styles.loadingEntry} role="status" data-loading={loading}>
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
