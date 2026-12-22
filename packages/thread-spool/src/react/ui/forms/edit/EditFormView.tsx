import { CommentFormLayout } from "../layout/CommentFormLayout";
import Button from "../../primitives/Button";
import type { DismissibleFormViewProps } from "../layout/formViewProps";

export interface EditFormViewProps extends DismissibleFormViewProps {
  /** The text is as it was when the form opened: Save is unavailable, and Escape cancels. */
  unchanged: boolean;
}

export function EditFormView({
  input,
  unchanged,
  lock,
  formHelp,
  loading,
  errorMsg,
  maxCommentLength,
  onInputChange,
  onSubmit,
  onCancel,
  className,
  autoFocus = true,
}: EditFormViewProps) {
  return (
    <CommentFormLayout
      label="Edit form"
      className={className}
      bodyLabel="Edit your comment"
      bodyLabelVisible
      formHelp={formHelp}
      body={input}
      onBodyChange={onInputChange}
      maxCommentLength={maxCommentLength}
      lock={lock}
      loading={loading}
      errorMsg={errorMsg}
      onSubmit={onSubmit}
      onCancel={onCancel}
      pristine={unchanged}
      autoFocus={autoFocus}
      actions={
        <Button
          type="submit"
          disabled={
            loading ||
            lock !== undefined ||
            !input.trim() ||
            input.length > maxCommentLength ||
            unchanged
          }
          busy={loading}
        >
          {loading ? "Saving" : "Save"}
        </Button>
      }
    />
  );
}
