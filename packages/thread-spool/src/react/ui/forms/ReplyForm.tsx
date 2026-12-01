import { getErrorMessage } from "../feedback/errorMessages";
import { CommentFormLayout } from "./CommentFormLayout";
import { memo, useEffect, useRef } from "react";
import { useCommentInput } from "./useCommentInput";
import { useSubmitComment } from "../../client/hooks/useSubmitComment";
import { useDiscussionInteractions } from "../discussion/DiscussionInteractionContext";
import { useThreadSpoolSession } from "../../client/context/SessionContext";
import LoadingIndicator from "../primitives/LoadingIndicator";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import type { CommentCreateDraft } from "@/core/models/commentDraft";

import { usePresentation } from "../context/PresentationContext";

interface Props {
  parentId: string;
  onCancel: () => void;
  onSuccess?: () => void;
}

function ReplyForm({ parentId, onCancel, onSuccess }: Props) {
  const { classNames } = usePresentation();
  const { viewer } = useThreadSpoolSession();
  const { allowAnonymous, maxCommentLength, maxDisplayNameLength, inputMimeType, formHelp } =
    useThreadSpoolConfig();
  const { onCommentCreated } = useDiscussionInteractions();

  const { loading, submitComment } = useSubmitComment();

  const { input, setInput, displayName, setDisplayName, errorMsg, setErrorMsg, validateAll } =
    useCommentInput();

  // The write resolves after this render, so close through the callback the parent
  // most recently rendered rather than the one captured at submit time.
  const closeOnSuccess = useRef(onSuccess);
  useEffect(() => {
    closeOnSuccess.current = onSuccess;
  }, [onSuccess]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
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
        onCommentCreated(comment);
        closeOnSuccess.current?.();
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
    <CommentFormLayout
      label="Reply form"
      className={classNames.form}
      bodyLabel="Reply"
      bodyPlaceholder="Write a reply…"
      formHelp={formHelp}
      body={input}
      onBodyChange={(value) => {
        setInput(value);
        setErrorMsg(null);
      }}
      maxCommentLength={maxCommentLength}
      guestName={
        viewer
          ? undefined
          : {
              value: displayName,
              onValueChange: (value) => {
                setDisplayName(value);
                setErrorMsg(null);
              },
              maxLength: maxDisplayNameLength,
              placeholder: allowAnonymous ? "Name" : "Sign in to post",
              disabled: !allowAnonymous,
              autoComplete: "name",
            }
      }
      loading={loading}
      errorMsg={errorMsg}
      onSubmit={handleSubmit}
      onCancel={onCancel}
      // A signed-in viewer has no name field, so a name typed before sign-in is not at stake.
      pristine={!input.trim() && (!!viewer || !displayName.trim())}
      autoFocus
      actions={
        <button
          type="submit"
          disabled={loading || !input.trim() || input.length > maxCommentLength}
          data-busy={loading || undefined}
        >
          {loading && (
            <span aria-hidden="true">
              <LoadingIndicator />
            </span>
          )}
          {loading ? "Replying" : "Reply"}
        </button>
      }
    />
  );
}

export default memo(ReplyForm);
