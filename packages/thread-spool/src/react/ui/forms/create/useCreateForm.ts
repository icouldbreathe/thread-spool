import { useEffect, useRef, type FormEvent } from "react";
import type { CommentCreateDraft } from "@/core/models/commentDraft";
import { useCommentInput } from "../layout/useCommentInput";
import { useSubmitComment } from "../../../client/hooks/useSubmitComment";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";
import { useThreadSpoolSession } from "../../../client/context/SessionContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { getErrorMessage } from "../../feedback/errorMessages";
import { useDiscussion } from "../../../client/context/DiscussionContext";
import { useViewer } from "../../../client/hooks/useViewer";
import type { FormLock } from "../layout/formLock";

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
 * Whether a name field is needed, and whether the discussion and the reader allow
 * posting, are decided here, so every form reads them the same way.
 */
export function useCreateForm({ parentId, onSuccess }: UseCreateFormOptions = {}) {
  const { onCommentCreated, guestName: rememberedName } = useDiscussionInteractions();

  const { allowAnonymous, inputMimeType, maxCommentLength, maxDisplayNameLength } =
    useThreadSpoolConfig();

  const commentInputState = useCommentInput({ defaultDisplayName: rememberedName });
  const { user } = useThreadSpoolSession();
  const { locked } = useDiscussion();
  // Until the viewer arrives, or if it fails to, the form is offered: the backend refuses
  // what the viewer may not do.
  const { data: viewer } = useViewer();
  const permitted = parentId
    ? (viewer?.permissions.canReply ?? true)
    : (viewer?.permissions.canComment ?? true);
  // A locked discussion shuts the form for everyone, so it is the reason shown first.
  let lock: FormLock | undefined;
  if (locked) lock = "discussion-locked";
  else if (!user && !allowAnonymous) lock = "guests-off";
  else if (!permitted) lock = parentId ? "cannot-reply" : "cannot-comment";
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
    if (loading || lock !== undefined || !validateAll()) return;

    const draft: CommentCreateDraft = {
      parentId: parentId ?? null,
      ...(user ? {} : { guestName: displayName }),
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
        onCommentCreated({
          id: comment?.id ?? null,
          comment,
          parentId: draft.parentId,
          guestName: draft.guestName,
        });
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
    showGuestName: !user,
    lock,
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
