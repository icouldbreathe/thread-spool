import type { FormEventHandler } from "react";
import { CommentFormLayout } from "../layout/CommentFormLayout";
import { guestNameOptions } from "../layout/guestNameOptions";
import Button from "../../primitives/Button";
import type { FormLock } from "../layout/formLock";
import type { ThreadSpoolConfig } from "@/core/config";

export interface ReplyFormViewProps {
  input: string;
  displayName: string;
  showGuestName: boolean;
  lock?: FormLock;
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** The fields are disabled and Reply reads Replying. */
  loading: boolean;
  /** The failure to show in the bar. Null shows none. */
  errorMsg: string | null;
  /** Text past it is kept and marked, and cannot be posted. */
  maxCommentLength: number;
  maxDisplayNameLength: number;
  onInputChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Called by Cancel, and by Escape while nothing has been written. */
  onCancel: () => void;
  /** Whether the writing line takes focus when the form opens. Defaults to true. */
  autoFocus?: boolean;
  className?: string;
}

/** Unlike the root comment form's, its name field asks the browser for a name. */
export function ReplyFormView({
  input,
  displayName,
  showGuestName,
  lock,
  formHelp,
  loading,
  errorMsg,
  maxCommentLength,
  maxDisplayNameLength,
  onInputChange,
  onDisplayNameChange,
  onSubmit,
  onCancel,
  className,
  autoFocus = true,
}: ReplyFormViewProps) {
  return (
    <CommentFormLayout
      label="Reply form"
      className={className}
      bodyLabel="Reply"
      bodyPlaceholder="Write a reply…"
      formHelp={formHelp}
      body={input}
      onBodyChange={onInputChange}
      maxCommentLength={maxCommentLength}
      guestName={guestNameOptions({
        showGuestName,
        locked: lock !== undefined,
        value: displayName,
        onValueChange: onDisplayNameChange,
        maxLength: maxDisplayNameLength,
        autoComplete: "name",
      })}
      lock={lock}
      loading={loading}
      errorMsg={errorMsg}
      onSubmit={onSubmit}
      onCancel={onCancel}
      // A signed-in viewer has no name field, so a name typed before sign-in is not at stake.
      pristine={!input.trim() && (!showGuestName || !displayName.trim())}
      autoFocus={autoFocus}
      actions={
        <Button
          type="submit"
          disabled={
            loading ||
            lock !== undefined ||
            !input.trim() ||
            input.length > maxCommentLength ||
            (showGuestName && displayName.length > maxDisplayNameLength)
          }
          busy={loading}
        >
          {loading ? "Replying" : "Reply"}
        </Button>
      }
    />
  );
}
