import styles from "./feedback.module.css";
import { memo, useId } from "react";

/**
 * A form's failure, which is announced at once, or a notice of why it cannot be used, which is
 * plain text.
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
