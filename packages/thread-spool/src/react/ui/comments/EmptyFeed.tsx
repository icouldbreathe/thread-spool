import { WaitingAvatar } from "../primitives/WaitingAvatar";
import styles from "./comments.module.css";

interface Props {
  /** "discussion" when there are no comments at all; "page" when only this page is empty. */
  variant: "discussion" | "page";
}

/**
 * What the feed shows in place of its list when there is nothing in it. An empty
 * discussion invites the first comment, with a face waiting where its avatar will
 * sit; an empty later page only says so.
 */
export default function EmptyFeed({ variant }: Props) {
  if (variant === "page") return <p className={styles.emptyPage}>No comments on this page.</p>;
  return (
    <div className={styles.empty}>
      {/* Where the first comment's avatar will sit. */}
      <span className={styles.seat}>
        <WaitingAvatar />
      </span>
      <div>
        <p className={styles.emptyTitle}>No comments yet.</p>
        <p>Be the first!</p>
      </div>
    </div>
  );
}
