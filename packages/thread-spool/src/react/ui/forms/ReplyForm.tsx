import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./forms.module.css";
import { BodyField } from "./BodyField";
import { GuestNameField } from "./GuestNameField";
import { memo, useEffect, useEffectEvent, useRef, useId } from "react";
import { useCommentInput } from "./useCommentInput";
import { useSubmitComment } from "../../client/hooks/useSubmitComment";
import { useDiscussionInteractions } from "../discussion/DiscussionInteractionContext";
import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { StatusMessage } from "../feedback/StatusMessage";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import type { CommentCreateDraft } from "@/core/models/commentDraft";

import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";

interface Props {
  parentId: string;
  onCancel: () => void;
  onSuccess?: () => void;
}

function ReplyForm({ parentId, onCancel, onSuccess }: Props) {
  const id = useId();
  const { classNames } = usePresentation();
  const { viewer } = useThreadSpoolSession();
  const { allowAnonymous, maxCommentLength, maxDisplayNameLength, inputMimeType } =
    useThreadSpoolConfig();
  const { onCommentCreated } = useDiscussionInteractions();

  const { loading, submitComment } = useSubmitComment();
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
    textareaRef.current?.focus();
  }, []);

  const finishReply = useEffectEvent(() => {
    setSuccessMsg(null);
    onSuccess?.();
  });

  useEffect(() => {
    if (successMsg === null) return;
    const timeout = setTimeout(() => {
      finishReply();
    }, 1000);
    return () => clearTimeout(timeout);
  }, [successMsg]);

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

    submitComment(draft, {
      onSuccess: (comment) => {
        setInput("");
        setSuccessMsg("Posted!");
        onCommentCreated(comment);
      },
      onError: (error) => {
        setErrorMsg(
          getErrorMessage(
            error,
            "Something went wrong while posting. Check the discussion before trying again.",
          ),
        );
      },
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        // Escape leaves the composer, and a submit in flight keeps it open.
        if (event.key !== "Escape" || busy || !onCancel) return;
        event.stopPropagation();
        onCancel();
      }}
      className={joinClasses("thread-spool-form", styles.form, classNames.form)}
      aria-label="Reply form"
      data-dismissible=""
    >
      <div>
        <div>
          {!viewer && (
            <GuestNameField
              id={`${id}-name`}
              describedBy={`${id}-status`}
              value={displayName}
              onValueChange={(value) => {
                setDisplayName(value);
                setErrorMsg(null);
              }}
              placeholder={allowAnonymous ? "Name" : "Sign in to post"}
              disabled={!allowAnonymous || busy}
              maxLength={maxDisplayNameLength}
              autoComplete="name"
            />
          )}
          <BodyField
            id={`${id}-text`}
            label="Reply"
            describedBy={`${id}-status`}
            ref={textareaRef}
            placeholder="Write a reply..."
            value={input}
            maxLength={maxCommentLength}
            onValueChange={(value) => {
              setInput(value);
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
          <button type="submit" disabled={busy || !input.trim()}>
            Reply
          </button>
          <button
            type="button"
            className={styles.cancel}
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

export default memo(ReplyForm);
