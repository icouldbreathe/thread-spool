import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./forms.module.css";
import controls from "../primitives/primitives.module.css";
import { memo, useEffect, useRef, useId } from "react";
import { useCommentInput } from "../../client/hooks/useCommentInput";
import { useSubmitComment } from "../../client/hooks/useSubmitComment";
import { useCommentActions } from "../../client/context/CommentActionContext";
import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { StatusMessage } from "../feedback/StatusMessage";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";
import type { CommentCreateDraft } from "@/core/types";

import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";
import { UI_MOTION } from "../utils/motion";

interface Props {
  parentId: string;
  onCancel: () => void;
  onSuccess?: () => void;
}

function InlineReplyForm({ parentId, onCancel, onSuccess }: Props) {
  const id = useId();
  const { classNames } = usePresentation();
  const { viewer } = useThreadSpoolSession();
  const {
    allowAnonymous,
    maxCommentLength,
    maxDisplayNameLength,
    inputMimeType,
  } = useThreadSpoolConfig();
  const { discussionId, onNewComment } = useCommentActions();
  
  const { loading, submitComment } = useSubmitComment(discussionId);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    input,
    setInput,
    displayName,
    setDisplayName,
    errorMsg,
    setErrorMsg,
    successMsg,
    setSuccessMsg,
    validateAll,
  } = useCommentInput();
  const busy = loading || successMsg !== null;

  useEffect(() => {
    const timeout = setTimeout(() => {
      textareaRef.current?.focus();
    }, UI_MOTION.collapse);

    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (successMsg === null) return;
    const timeout = setTimeout(() => {
      setSuccessMsg(null);
      onSuccess?.();
    }, 1000);
    return () => clearTimeout(timeout);
  }, [successMsg, onSuccess, setSuccessMsg]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!validateAll()) return;

    const draft: CommentCreateDraft = {
      parentId,
      author: viewer ? { type: "authenticated" } : { type: "guest", displayName },
      body: {
        source: {
          value: input,
          mimeType: inputMimeType ?? "text/markdown",
        },
      },
    };

    submitComment(
      { draft },
      {
        onSuccess: comment => {
          setInput("");
          setSuccessMsg("Posted!");
          onNewComment(comment);
        },
        onError: error => {
          setErrorMsg(getErrorMessage(error, "Something went wrong while posting. Check the discussion before trying again."));
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className={joinClasses("thread-spool-form", styles.form, classNames.form)} aria-label="Reply form">
      <div>
        <div>
          {!viewer && (
            <div className={styles.name}>
              <label htmlFor={`${id}-name`} className={controls.visuallyHidden}>
                Name
              </label>
              <input
                id={`${id}-name`}
                type="text"
                placeholder={
                  allowAnonymous ? "Name" : "Sign in to post"
                }
                value={displayName}
                onChange={e => {
                  setDisplayName(e.target.value);
                  setErrorMsg(null);
                }}
                disabled={!allowAnonymous || busy}
                maxLength={maxDisplayNameLength}
                className={styles.field}
                aria-label="Name"
                autoComplete="name"
              />
            </div>
          )}
          <label htmlFor={`${id}-text`} className={controls.visuallyHidden}>
            Reply
          </label>
          <textarea
            id={`${id}-text`}
            aria-describedby={`${id}-status`}
            ref={textareaRef}
            className={styles.field}
            placeholder="Write a reply..."
            value={input}
            maxLength={maxCommentLength}
            onChange={e => {
              setInput(e.target.value);
              setErrorMsg(null);
            }}
            disabled={busy}
          />
        </div>

        <StatusMessage
          id={`${id}-status`}
          loading={loading}
          errorMsg={errorMsg}
          successMsg={successMsg}
          loadingText="Posting.."
        />

        <div className={styles.actions}>
          <button
            type="submit"
            disabled={busy || !input.trim()}
          >
            Reply
          </button>
          <button
            type="button"
            onClick={() => {
              setSuccessMsg(null);
              onCancel();
            }}
            disabled={loading}
          >
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

export default memo(InlineReplyForm);
