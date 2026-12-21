import type { FormEventHandler } from "react";
import { CommentFormLayout } from "../layout/CommentFormLayout";
import Button from "../../primitives/Button";
import type { FormLock } from "../layout/formLock";
import type { ThreadSpoolConfig } from "@/core/config";

export interface EditFormViewProps {
  input: string;
  /** The text is as it was saved: Save is unavailable, and Escape cancels. */
  unchanged: boolean;
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** Why the form is locked, if it is: the text stays, and the form can only be cancelled. */
  lock?: FormLock;
  /** The field is disabled and Save reads Saving. */
  loading: boolean;
  /** The failure to show in the bar. Null shows none. */
  errorMsg: string | null;
  /** Text past it is kept and marked, and cannot be saved. */
  maxCommentLength: number;
  onInputChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Called by Cancel, and by Escape while the text is unchanged. */
  onCancel: () => void;
  /** Whether the writing line takes focus when the form opens. Defaults to true. */
  autoFocus?: boolean;
  className?: string;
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
