import type { FormEventHandler } from "react";
import { CommentFormLayout } from "../layout/CommentFormLayout";
import Button from "../../primitives/Button";
import type { FormLock } from "../layout/formLock";
import type { ThreadSpoolConfig } from "@/core/config";

export interface EditFormViewProps {
  /** The comment text in the writing line. */
  input: string;
  /** The text is as it was saved: Save is unavailable, and Escape cancels. */
  unchanged: boolean;
  /** Help for writers, opened by a "?" button in the bar. Without it there is no button. */
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** Why the form is locked, if it is: the text stays, and the form can only be cancelled. */
  lock?: FormLock;
  /** Set while the changes are saving: the field is disabled and Save reads Saving. */
  loading: boolean;
  /** The failure to show in the bar. Null shows none. */
  errorMsg: string | null;
  /** The most characters a comment may have. Text past it is kept and marked, and cannot be saved. */
  maxCommentLength: number;
  /** Called with the comment text each time it changes. */
  onInputChange: (value: string) => void;
  /** Called when the form is submitted. */
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Called by Cancel, and by Escape while the text is unchanged. */
  onCancel: () => void;
  /** Whether the writing line takes focus when the form opens. Defaults to true. */
  autoFocus?: boolean;
  /** Layout hooks for the surface that places the form. */
  className?: string;
}

/**
 * A comment's edit form. It stands where the comment's text was, so its field
 * carries a visible label, and it takes focus when it opens. It has no name field:
 * an edit keeps the comment's author.
 */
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
