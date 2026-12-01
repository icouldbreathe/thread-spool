import { CommentFormLayout } from "./CommentFormLayout";
import type { FormEventHandler, ReactNode } from "react";
import LoadingIndicator from "../primitives/LoadingIndicator";
import type { ThreadSpoolConfig } from "@/core/config";

export interface ComposerFormProps {
  input: string;
  displayName: string;
  showGuestName: boolean;
  /** Guests cannot post here, so the name field asks for a sign-in instead. */
  signInRequired?: boolean;
  header?: ReactNode;
  formHelp?: ThreadSpoolConfig["formHelp"];
  loading: boolean;
  errorMsg: string | null;
  maxCommentLength: number;
  maxDisplayNameLength: number;
  onInputChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  className?: string;
}

/**
 * The main composer's form. It has nothing to dismiss, so it rests as a single
 * quiet line until it is used: focusing it, or leaving text in it, reveals the
 * guest name field and the bar. The stylesheet decides that from focus and the
 * placeholder state, so there is no second source of truth in React.
 */
export function ComposerForm({
  input,
  displayName,
  showGuestName,
  signInRequired = false,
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
}: ComposerFormProps) {
  const isDisabled = loading || !input.trim() || input.length > maxCommentLength;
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
      guestName={
        showGuestName
          ? {
              value: displayName,
              onValueChange: onDisplayNameChange,
              maxLength: maxDisplayNameLength,
              placeholder: signInRequired ? "Sign in to post" : undefined,
              disabled: signInRequired,
            }
          : undefined
      }
      loading={loading}
      errorMsg={errorMsg}
      onSubmit={onSubmit}
      actions={
        <button
          type="submit"
          disabled={isDisabled}
          aria-disabled={isDisabled}
          data-busy={loading || undefined}
        >
          {loading && (
            <span aria-hidden="true">
              <LoadingIndicator />
            </span>
          )}
          {loading ? "Posting" : "Post"}
        </button>
      }
    />
  );
}
