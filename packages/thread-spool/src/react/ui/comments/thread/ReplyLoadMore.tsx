import type { RefObject } from "react";
import ErrorMessage from "../../feedback/ErrorMessage";
import LoadingIndicator from "../../primitives/LoadingIndicator";
import controls from "../../primitives/primitives.module.css";
import type { LineDraw } from "./LineRow";
import { ReplyControlRow } from "./ReplyControlRow";
import styles from "./thread.module.css";

export interface ReplyLoadMoreProps {
  /** A load-more row always closes the drawing, so an elbow. */
  draw?: LineDraw | null;
  /** The owning list's action. */
  lineAction?: RefObject<(() => void) | null>;
  hasMore: boolean;
  loading: boolean;
  errorMessage: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
}

export function ReplyLoadMore({
  draw = null,
  lineAction,
  hasMore,
  loading,
  errorMessage,
  onLoadMore,
  onRetry,
}: ReplyLoadMoreProps) {
  if (errorMessage) {
    return (
      <ReplyControlRow control="more" draw={draw} lineAction={lineAction}>
        <div>
          <ErrorMessage message={errorMessage} variant="inline" />
          <button type="button" className={styles.loadMore} disabled={loading} onClick={onRetry}>
            Try again
          </button>
        </div>
      </ReplyControlRow>
    );
  }

  if (!hasMore) return null;

  return (
    <ReplyControlRow control="more" draw={draw} lineAction={lineAction}>
      <button type="button" className={styles.loadMore} disabled={loading} onClick={onLoadMore}>
        {loading ? (
          <>
            <LoadingIndicator />
            <span className={controls.visuallyHidden}>Loading</span>
          </>
        ) : (
          "Load more replies"
        )}
      </button>
    </ReplyControlRow>
  );
}
