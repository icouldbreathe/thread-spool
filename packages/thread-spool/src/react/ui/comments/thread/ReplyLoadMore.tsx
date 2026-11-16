import ErrorMessage from "../../feedback/ErrorMessage";
import LoadingIndicator from "../../primitives/LoadingIndicator";
import { ReplyControlRow } from "./ReplyControlRow";
import styles from "./thread.module.css";

export interface ReplyLoadMoreProps {
  hasMore: boolean;
  loading: boolean;
  errorMessage: string | null;
  onLoadMore: () => void;
  onRetry: () => void;
}

export function ReplyLoadMore({
  hasMore,
  loading,
  errorMessage,
  onLoadMore,
  onRetry,
}: ReplyLoadMoreProps) {
  if (errorMessage) {
    return (
      <ReplyControlRow control="more">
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
    <ReplyControlRow control="more">
      <button type="button" className={styles.loadMore} disabled={loading} onClick={onLoadMore}>
        {loading ? <LoadingIndicator /> : "Load more replies"}
      </button>
    </ReplyControlRow>
  );
}
