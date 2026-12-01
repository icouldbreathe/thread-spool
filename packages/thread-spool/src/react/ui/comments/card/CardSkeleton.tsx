import styles from "./card.module.css";
import proseStyles from "./prose.module.css";
import { joinClasses } from "../../utils/classNames";

/** Lines of text in each of the row shapes, which repeat down a list. */
const SHAPE_LINES = [2, 1, 2];

/**
 * A comment card still to come, drawn with the card's own classes, so its spacing,
 * type and narrow layout are the card's. The elements follow `CommentCard`,
 * `CommentHeader` and `CommentFooter` by hand: change them together. Decorative, so
 * it takes no public hooks and holds nothing to act on.
 */
export function CardSkeleton({ index }: { index: number }) {
  const shape = index % SHAPE_LINES.length;
  return (
    <div className={styles.card} data-skeleton={shape}>
      <div className={styles.header}>
        <span className={styles.avatarSlot}>
          <span className={joinClasses(styles.avatar, styles.ghostAvatar)} />
        </span>
        <div className={styles.identity}>
          <span className={styles.author}>
            <span className={joinClasses(styles.ghost, styles.ghostName)} />
          </span>
          <span className={styles.byline}>
            <span className={joinClasses(styles.ghost, styles.ghostByline)} />
          </span>
        </div>
      </div>
      <div className={styles.content}>
        <div className={proseStyles.prose}>
          <p>
            {Array.from({ length: SHAPE_LINES[shape] }, (_, line) => (
              <span key={line} className={joinClasses(styles.ghost, styles.ghostText)} />
            ))}
          </p>
        </div>
        <div className={styles.meta}>
          <span className={styles.when}>
            <span className={joinClasses(styles.ghost, styles.ghostTime)} />
          </span>
          <span className={styles.divider} />
          <div className={styles.actions}>
            <span className={styles.action}>
              <span className={joinClasses(styles.ghost, styles.ghostAction)} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
