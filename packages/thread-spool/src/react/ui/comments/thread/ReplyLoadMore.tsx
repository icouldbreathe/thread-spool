import type { Ref, RefObject } from "react";
import ErrorMessage from "../../feedback/ErrorMessage";
import LoadingIndicator from "../../primitives/LoadingIndicator";
import type { LineDraw } from "./LineRow";
import { ReplyControlRow } from "./ReplyControlRow";
import styles from "./thread.module.css";

export interface ReplyLoadMoreProps {
  /** A load-more row always closes the drawing, so an elbow. */
  draw?: LineDraw | null;
  /** The owning list's action. */
  lineAction?: RefObject<(() => void) | null>;
  /** Whether more replies can be loaded. Without any, and without an error, nothing is drawn. */
  hasMore: boolean;
  /** Set while a load is running: the words stay and the busy mark joins them. */
  loading: boolean;
  /** Why the last load failed. Set, it replaces the button with the error and a retry. */
  errorMessage: string | null;
  /** Called when Load more replies is pressed. */
  onLoadMore: () => void;
  /** Called when Try again is pressed after a failed load. */
  onRetry: () => void;
  /** Put on whichever button the row is showing. */
  controlRef?: Ref<HTMLButtonElement>;
}

export function ReplyLoadMore({
  draw = null,
  lineAction,
  hasMore,
  loading,
  errorMessage,
  onLoadMore,
  onRetry,
  controlRef,
}: ReplyLoadMoreProps) {
  if (errorMessage) {
    return (
      <ReplyControlRow control="more" draw={draw} lineAction={lineAction}>
        <ErrorMessage
          message={errorMessage}
          retry={onRetry}
          retrying={loading}
          retryRef={controlRef}
          className={styles.loadError}
        />
      </ReplyControlRow>
    );
  }

  if (!hasMore) return null;

  return (
    <ReplyControlRow control="more" draw={draw} lineAction={lineAction}>
      {/* The words stay while it loads, so the control keeps its width and
          its accessible name; the mark only joins them. */}
      <button
        ref={controlRef}
        type="button"
        className={styles.loadMore}
        // Not the native attribute, which would drop focus from the button pressed.
        aria-disabled={loading || undefined}
        onClick={() => {
          if (!loading) onLoadMore();
        }}
      >
        {loading && <LoadingIndicator />}
        Load more replies
      </button>
    </ReplyControlRow>
  );
}
