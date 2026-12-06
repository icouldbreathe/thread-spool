import { CommentFormLayout } from "../layout/CommentFormLayout";
import { guestNameOptions } from "../layout/guestNameOptions";
import type { FormEventHandler, ReactNode } from "react";
import Button from "../../primitives/Button";
import type { FormLock } from "../layout/formLock";
import type { ThreadSpoolConfig } from "@/core/config";

export interface RootCommentFormViewProps {
  /** The comment text in the writing line. */
  input: string;
  /** The guest's name in the name field. */
  displayName: string;
  /** Whether to show the name field, for a reader who has to name themselves. */
  showGuestName: boolean;
  /** Why the form is locked, if it is. */
  lock?: FormLock;
  /** Content above the form's fields. */
  header?: ReactNode;
  /** Help for writers, opened by a "?" button in the bar. Without it there is no button. */
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** Set while the comment is posting: the fields are disabled and Post reads Posting. */
  loading: boolean;
  /** The failure to show in the bar. Null shows none. */
  errorMsg: string | null;
  /** The most characters a comment may have. Text past it is kept and marked, and cannot be posted. */
  maxCommentLength: number;
  /** The most characters the guest's name may have. */
  maxDisplayNameLength: number;
  /** Called with the comment text each time it changes. */
  onInputChange: (value: string) => void;
  /** Called with the guest's name each time it changes. */
  onDisplayNameChange: (value: string) => void;
  /** Called when the form is submitted. */
  onSubmit: FormEventHandler<HTMLFormElement>;
  /** Layout hooks for the surface that places the form. */
  className?: string;
}

/**
 * The root comment form's view. It has nothing to dismiss, so it rests as a single
 * quiet line until it is used: focusing it, or leaving text in it, reveals the
 * guest name field and the bar. The stylesheet decides that from focus and the
 * placeholder state, so there is no second source of truth in React.
 */
export function RootCommentFormView({
  input,
  displayName,
  showGuestName,
  lock,
  header,
  formHelp,
  loading,
  errorMsg,
  maxCommentLength,
  maxDisplayNameLength,
  onInputChange,
  onDisplayNameChange,
  onSubmit,
  className,
}: RootCommentFormViewProps) {
  const nameOverLimit = showGuestName && displayName.length > maxDisplayNameLength;
  const isDisabled =
    loading ||
    lock !== undefined ||
    !input.trim() ||
    input.length > maxCommentLength ||
    nameOverLimit;
  return (
    <CommentFormLayout
      label="Comment form"
      className={className}
      header={header}
      formHelp={formHelp}
      bodyLabel="Comment text"
      bodyPlaceholder="Write a comment…"
      body={input}
      onBodyChange={onInputChange}
      maxCommentLength={maxCommentLength}
      guestName={guestNameOptions({
        showGuestName,
        locked: lock !== undefined,
        value: displayName,
        onValueChange: onDisplayNameChange,
        maxLength: maxDisplayNameLength,
      })}
      lock={lock}
      loading={loading}
      errorMsg={errorMsg}
      onSubmit={onSubmit}
      actions={
        <Button type="submit" disabled={isDisabled} busy={loading}>
          {loading ? "Posting" : "Post"}
        </Button>
      }
    />
  );
}
