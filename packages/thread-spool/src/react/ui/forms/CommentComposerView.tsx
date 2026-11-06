import styles from "./forms.module.css";
import { CommentTextField } from "./CommentTextField";
import { GuestNameField } from "./GuestNameField";
import { memo, useId, type FormEventHandler } from "react";
import type { ThreadSpoolViewer } from "@/core/session";
import { StatusMessage } from "../feedback/StatusMessage";
import Throbber from "../primitives/Throbber";
import { joinClasses } from "../utils/classNames";

export interface CommentComposerViewProps {
  input: string;
  displayName: string;
  viewer: ThreadSpoolViewer | null;
  loading: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  maxCommentLength: number;
  maxDisplayNameLength: number;
  onInputChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onSignOut?: () => void | Promise<void>;
  className?: string;
}

export const CommentComposerView = memo(function CommentComposerView({
  input,
  displayName,
  viewer,
  loading,
  errorMsg,
  successMsg,
  maxCommentLength,
  maxDisplayNameLength,
  onInputChange,
  onDisplayNameChange,
  onSubmit,
  onSignOut,
  className,
}: CommentComposerViewProps) {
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
      {!viewer ? (
        <GuestNameField
          id={`${id}-name`}
          value={displayName}
          onValueChange={onDisplayNameChange}
          disabled={busy}
          maxLength={maxDisplayNameLength}
          showCount={showNameCount}
        />
      ) : (
        <div className={styles.viewer}>
          <div className={styles.viewerIdentity}>
            {viewer.avatarUrl && <img src={viewer.avatarUrl} alt="avatar" width={28} height={28} />}
            <span>
              Signed in as <b>{viewer.displayName}</b>
            </span>
          </div>
          {onSignOut && (
            <button type="button" onClick={() => onSignOut()}>
              Sign out
            </button>
          )}
        </div>
      )}
      <CommentTextField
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
          {loading ? <Throbber /> : "Post"}
        </button>
      </div>
    </form>
  );
});
