import styles from "./comments.module.css";
import controls from "../primitives/primitives.module.css";
import { joinClasses } from "../utils/classNames";
import { useEffect, useState, memo } from "react";

interface Props {
  loading: boolean;
  count?: number;
  immediate?: boolean;
  type?: "skeleton" | "text";
}

function CommentsLoading({ loading, count = 1, immediate = false, type = "skeleton" }: Props) {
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
        <p>Loading comments..</p>
      </div>
    );
  }

  return (
    <div className={styles.loadingEntry} role="status" data-loading={loading}>
      <span className={controls.visuallyHidden}>Loading comments..</span>
      <ul aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={styles.skeleton}>
            <div className={styles.header}>
              <div className={joinClasses(styles.shape, styles.avatar)} />
              <div className={joinClasses(styles.shape, styles.name)} />
            </div>
            <div className={styles.content}>
              <div className={joinClasses(styles.shape, styles.body)} />
              <div className={joinClasses(styles.shape, styles.meta)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default memo(CommentsLoading);
