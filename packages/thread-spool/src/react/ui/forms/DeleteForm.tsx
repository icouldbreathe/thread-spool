import { memo, useEffect, useId, useRef } from "react";
import styles from "./forms.module.css";
import { StatusMessage } from "../feedback/StatusMessage";
import LoadingIndicator from "../primitives/LoadingIndicator";
import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";

interface Props {
  /** Set while the delete is running: the buttons are disabled and Delete reads Deleting. */
  loading: boolean;
  /** A failed attempt, shown under the question until the form closes. */
  errorMsg: string | null;
  /** Called when the reader confirms the delete. */
  onConfirm: () => void;
  /** Called when the reader cancels, or presses Escape. */
  onCancel: () => void;
}

/**
 * Asks before a comment is deleted: the question heading the form, as a label
 * heads the edit form, over a comment form's bar with nothing to write. The card
 * owns the write and its failure.
 */
function DeleteForm({ loading, errorMsg, onConfirm, onCancel }: Props) {
  const { classNames } = usePresentation();
  const id = useId();
  const questionId = `${id}-question`;
  const statusId = `${id}-status`;
  const describedBy = errorMsg ? `${questionId} ${statusId}` : questionId;
  const formRef = useRef<HTMLFormElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Cancel takes focus when the form opens, so a second Enter deletes nothing, and
  // again after a failure: disabling the buttons dropped it. Focus the reader has
  // since moved elsewhere stays where they put it.
  useEffect(() => {
    if (loading) return;
    const { activeElement, body } = document;
    if (activeElement === body || formRef.current?.contains(activeElement)) {
      cancelRef.current?.focus();
    }
  }, [loading]);

  return (
    <form
      ref={formRef}
      className={joinClasses("thread-spool-form", styles.form, classNames.form)}
      onSubmit={(event) => {
        event.preventDefault();
        if (!loading) onConfirm();
      }}
      onKeyDown={(event) => {
        // Escape leaves the form, and a delete in flight keeps it open.
        if (event.key !== "Escape" || loading) return;
        // The form takes the whole key, so a dialog around it does not close as well.
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
      aria-label="Delete comment"
      aria-busy={loading || undefined}
      data-dismissible=""
    >
      <p id={questionId} className={joinClasses(styles.label, styles.question)}>
        Delete this comment?
      </p>
      <div className={styles.bar}>
        <StatusMessage id={statusId} errorMsg={errorMsg} />
        <div className={styles.submit}>
          <button
            ref={cancelRef}
            type="button"
            className={styles.cancel}
            onClick={onCancel}
            disabled={loading}
            aria-describedby={describedBy}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={styles.destructive}
            disabled={loading}
            data-busy={loading || undefined}
            aria-describedby={describedBy}
          >
            {loading && <LoadingIndicator />}
            {loading ? "Deleting" : "Delete"}
          </button>
        </div>
      </div>
    </form>
  );
}

export default memo(DeleteForm);
