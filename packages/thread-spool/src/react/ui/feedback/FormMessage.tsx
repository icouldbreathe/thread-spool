import styles from "./feedback.module.css";
import { memo, useId } from "react";

/**
 * A form's failure, or a notice of why it cannot be used. Pending and completed writes
 * are carried by the commit button, so this row stays empty until something needs an
 * answer. A failure is announced at once; a notice is plain, quiet text that waits.
 * The message is rendered from the current state, so it appears and clears in the
 * same commit: there is no retained copy to time out afterwards.
 */
export const FormMessage = memo(function FormMessage({
  id,
  errorMsg,
  notice = null,
}: {
  /** The id of the element holding the message, for a control to describe itself by. Generated when omitted. */
  id?: string;
  /** The failure to show. Null leaves the row empty. */
  errorMsg: string | null;
  /** Information, not a failure, such as why the form is locked. A failure takes its place. */
  notice?: string | null;
}) {
  const generatedId = useId();

  return (
    <div id={id ?? generatedId}>
      {errorMsg && (
        <p className={styles.status} data-status="error" role="alert">
          {errorMsg}
        </p>
      )}
      {!errorMsg && notice && (
        <p className={styles.status} data-status="notice">
          {notice}
        </p>
      )}
    </div>
  );
});
