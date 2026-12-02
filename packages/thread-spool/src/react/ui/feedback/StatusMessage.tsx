import styles from "./feedback.module.css";
import { memo, useId } from "react";

/**
 * A form's failure, and only its failure. Pending and completed writes are carried
 * by the commit button, so this row stays empty until something needs an answer.
 * The message is rendered from the current state, so it appears and clears in the
 * same commit: there is no retained copy to time out afterwards.
 */
export const StatusMessage = memo(function StatusMessage({
  id,
  errorMsg,
}: {
  /** The id of the element holding the message, for a control to describe itself by. Generated when omitted. */
  id?: string;
  /** The failure to show. Null leaves the row empty. */
  errorMsg: string | null;
}) {
  const generatedId = useId();

  return (
    <div id={id ?? generatedId}>
      {errorMsg && (
        <p className={styles.status} data-status="error" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
});
