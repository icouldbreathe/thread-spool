import styles from "./forms.module.css";
import controls from "../primitives/primitives.module.css";
import { memo, useId } from "react";
import { useCommentForm } from "../../client/context/CommentFormContext";
import { StatusMessage } from "../feedback/StatusMessage";
import Throbber from "../primitives/Throbber";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";
import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";

export const CommentFormInput = memo(function CommentFormInput() {
  const id = useId();
  const { classNames } = usePresentation();
  const { maxCommentLength, maxDisplayNameLength } = useThreadSpoolConfig();
  const {
    onSubmit,
    viewer,
    setErrorMsg,
    loading,
    displayName,
    setDisplayName,
    input,
    setInput,
    errorMsg,
    successMsg,
    onSignOut,
  } = useCommentForm();
  const showNameCount = displayName.length > maxDisplayNameLength * 0.7;
  const isDisabled =
    loading || !input.trim() || input.length > maxCommentLength || successMsg !== null;
  return (
    <form
      className={joinClasses("thread-spool-form", styles.form, classNames.form)}
      id={`${id}-form`}
      onSubmit={onSubmit}
      aria-label="Comment form"
    >
      {!viewer ? (
        <div className={styles.name}>
          <label htmlFor={`${id}-name`} className={controls.visuallyHidden}>
            Name
          </label>
          <input
            id={`${id}-name`}
            type="text"
            placeholder="Name"
            value={displayName}
            onChange={(e) => {
              setDisplayName(e.target.value);
              setErrorMsg(null);
            }}
            disabled={loading}
            maxLength={maxDisplayNameLength}
            className={styles.field}
            aria-label="Name"
            aria-invalid={displayName.length === maxDisplayNameLength}
            aria-describedby={showNameCount ? `${id}-name-count` : undefined}
          />
          {showNameCount && (
            <span
              id={`${id}-name-count`}
              className={styles.count}
              data-limit={displayName.length >= maxDisplayNameLength}
            >
              {displayName.length}/{maxDisplayNameLength}
            </span>
          )}
        </div>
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
      <label htmlFor={`${id}-text`} className={controls.visuallyHidden}>
        Comment text
      </label>
      <textarea
        id={`${id}-text`}
        placeholder="Add a comment..."
        value={input}
        onChange={(e) => {
          setInput(e.target.value);
          setErrorMsg(null);
        }}
        disabled={loading}
        maxLength={maxCommentLength}
        className={styles.field}
        aria-label="Comment text"
        aria-invalid={input.length === maxCommentLength}
        aria-describedby={`${id}-count ${id}-status`}
      />
      <span
        id={`${id}-count`}
        className={styles.count}
        data-limit={input.length >= maxCommentLength}
      >
        {input.length}/{maxCommentLength}
      </span>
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
