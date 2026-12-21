import { CommentFormLayout } from "../layout/CommentFormLayout";
import { guestNameOptions } from "../layout/guestNameOptions";
import type { FormEventHandler, ReactNode } from "react";
import Button from "../../primitives/Button";
import type { FormLock } from "../layout/formLock";
import type { ThreadSpoolConfig } from "@/core/config";

export interface RootCommentFormViewProps {
  input: string;
  displayName: string;
  showGuestName: boolean;
  lock?: FormLock;
  header?: ReactNode;
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** The fields are disabled and Post reads Posting. */
  loading: boolean;
  /** The failure to show in the bar. Null shows none. */
  errorMsg: string | null;
  /** Text past it is kept and marked, and cannot be posted. */
  maxCommentLength: number;
  maxDisplayNameLength: number;
  onInputChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  className?: string;
}

/**
 * The stylesheet opens and closes the form from focus and the placeholder state, so React holds no
 * second copy of that state.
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
