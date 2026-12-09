import { useEffect, useRef, type FormEvent } from "react";
import type { CommentCreateDraft } from "@/core/models/commentDraft";
import { useCommentInput } from "../layout/useCommentInput";
import { useSubmitComment } from "../../../client/hooks/useSubmitComment";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";
import { useThreadSpoolSession } from "../../../client/context/SessionContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { getErrorMessage } from "../../feedback/errorMessages";

export interface UseCreateFormOptions {
  /** The comment being replied to. Without it the comment is a root comment. */
  parentId?: string;
  /** Called once the comment has posted, after the input is cleared. The latest one given runs. */
  onSuccess?: () => void;
}

/**
 * The create-comment logic that the root comment form and the reply form share: the
 * draft, its validation and submission, and the feedback. It returns the props
 * of a props-only form view; the form adds its own labels, buttons and layout.
 * Whether a name field is needed and whether guests may post are decided here,
 * so every form reads them the same way.
 */
export function useCreateForm({ parentId, onSuccess }: UseCreateFormOptions = {}) {
  const { onCommentCreated } = useDiscussionInteractions();

  const { allowAnonymous, inputMimeType, maxCommentLength, maxDisplayNameLength } =
    useThreadSpoolConfig();

  const commentInputState = useCommentInput();
  const { viewer } = useThreadSpoolSession();
  const submitMutation = useSubmitComment();
  const { submitComment, loading } = submitMutation;

  const { input, setInput, validateAll, displayName, setDisplayName, errorMsg, setErrorMsg } =
    commentInputState;

  // The write resolves after this render, so close through the callback the parent
  // most recently rendered rather than the one captured at submit time.
  const closeOnSuccess = useRef(onSuccess);
  useEffect(() => {
    closeOnSuccess.current = onSuccess;
  }, [onSuccess]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || !validateAll()) return;

    const draft: CommentCreateDraft = {
      parentId: parentId ?? null,
      author: viewer ? { type: "authenticated" } : { type: "guest", displayName },
      body: {
        source: {
          value: input,
          mimeType: inputMimeType ?? "text/markdown",
        },
      },
    };

    submitComment(draft, {
      onSuccess: ({ id }) => {
        setInput("");
        onCommentCreated({ id, parentId: draft.parentId });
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

  return {
    input,
    displayName,
    showGuestName: !viewer,
    lock: !viewer && !allowAnonymous ? ("guests-off" as const) : undefined,
    loading,
    errorMsg,
    maxCommentLength,
    maxDisplayNameLength,
    onInputChange: (value: string) => {
      setInput(value);
      setErrorMsg(null);
    },
    onDisplayNameChange: (value: string) => {
      setDisplayName(value);
      setErrorMsg(null);
    },
    onSubmit: handleSubmit,
  };
}
