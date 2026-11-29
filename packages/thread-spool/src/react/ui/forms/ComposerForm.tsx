import styles from "./forms.module.css";
import { BodyField } from "./BodyField";
import { GuestNameField } from "./GuestNameField";
import { useId, type FormEventHandler, type ReactNode } from "react";
import { StatusMessage } from "../feedback/StatusMessage";
import LoadingIndicator from "../primitives/LoadingIndicator";
import { joinClasses } from "../utils/classNames";

export interface ComposerFormProps {
  input: string;
  displayName: string;
  showGuestName: boolean;
  header?: ReactNode;
  loading: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  maxCommentLength: number;
  maxDisplayNameLength: number;
  onInputChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  className?: string;
}

export function ComposerForm({
  input,
  displayName,
  showGuestName,
  header,
  loading,
  errorMsg,
  successMsg,
  maxCommentLength,
  maxDisplayNameLength,
  onInputChange,
  onDisplayNameChange,
  onSubmit,
  className,
}: ComposerFormProps) {
  const id = useId();
  const busy = loading || successMsg !== null;
  const showNameCount = displayName.length > maxDisplayNameLength * 0.7;
  const isDisabled =
    loading || !input.trim() || input.length > maxCommentLength || successMsg !== null;
  return (
    <form
      className={joinClasses("thread-spool-form", styles.form, className)}
      id={`${id}-form`}
      onSubmit={onSubmit}
      aria-label="Comment form"
    >
      {header}
      {showGuestName && (
        <GuestNameField
          id={`${id}-name`}
          describedBy={`${id}-status`}
          value={displayName}
          onValueChange={onDisplayNameChange}
          disabled={busy}
          maxLength={maxDisplayNameLength}
          showCount={showNameCount}
        />
      )}
      <BodyField
        id={`${id}-text`}
        label="Comment text"
        placeholder="Add a comment..."
        value={input}
        onValueChange={onInputChange}
        disabled={busy}
        maxLength={maxCommentLength}
        describedBy={`${id}-status`}
        showCount
      />
      <StatusMessage
        id={`${id}-status`}
        loading={loading}
        errorMsg={errorMsg}
        successMsg={successMsg}
        loadingText="Posting.."
      />
      <div className={styles.actions}>
        <button type="submit" disabled={isDisabled} aria-disabled={isDisabled}>
          {loading ? <LoadingIndicator /> : "Post"}
        </button>
      </div>
    </form>
  );
}
