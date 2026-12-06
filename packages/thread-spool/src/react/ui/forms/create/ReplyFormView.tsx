import type { FormEventHandler } from "react";
import { CommentFormLayout } from "../layout/CommentFormLayout";
import { guestNameOptions } from "../layout/guestNameOptions";
import Button from "../../primitives/Button";
import type { FormLock } from "../layout/formLock";
import type { ThreadSpoolConfig } from "@/core/config";

export interface ReplyFormViewProps {
  /** The reply text in the writing line. */
  input: string;
  /** The guest's name in the name field. */
  displayName: string;
  /** Whether to show the name field, for a reader who has to name themselves. */
  showGuestName: boolean;
  /** Why the form is locked, if it is. */
  lock?: FormLock;
  /** Help for writers, opened by a "?" button in the bar. Without it there is no button. */
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** Set while the reply is posting: the fields are disabled and Reply reads Replying. */
  loading: boolean;
  /** The failure to show in the bar. Null shows none. */
  errorMsg: string | null;
  /** The most characters a reply may have. Text past it is kept and marked, and cannot be posted. */
  maxCommentLength: number;
  /** The most characters the guest's name may have. */
  maxDisplayNameLength: number;
  /** Called with the reply text each time it changes. */
  onInputChange: (value: string) => void;
  /** Called with the guest's name each time it changes. */
  onDisplayNameChange: (value: string) => void;
  /** Called when the form is submitted. */
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Called by Cancel, and by Escape while nothing has been written. */
  onCancel: () => void;
  /** Whether the writing line takes focus when the form opens. Defaults to true. */
  autoFocus?: boolean;
  /** Layout hooks for the surface that places the form. */
  className?: string;
}

/**
 * A comment's reply form. It can be dismissed, so it shows Cancel and takes focus
 * when it opens. Unlike the root comment form's, its name field asks the browser for a name.
 */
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
