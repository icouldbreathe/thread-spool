import { useEffect, type FormEvent } from "react";
import type { CommentCreateDraft } from "@/core/models/commentDraft";
import { useCommentInput } from "./useCommentInput";
import { useSubmitComment } from "../../client/hooks/useSubmitComment";
import { useDiscussionInteractions } from "../discussion/DiscussionInteractionContext";
import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import { getErrorMessage } from "../feedback/errorMessages";

export function useCommentForm() {
  const { onCommentCreated } = useDiscussionInteractions();

  const { inputMimeType, maxCommentLength, maxDisplayNameLength } = useThreadSpoolConfig();

  const commentInputState = useCommentInput();
  const { viewer } = useThreadSpoolSession();
  const submitMutation = useSubmitComment();
  const { submitComment, loading } = submitMutation;

  const {
    input,
    setInput,
    validateAll,
    displayName,
    setDisplayName,
    errorMsg,
    successMsg,
    setSuccessMsg,
    setErrorMsg,
  } = commentInputState;

  useEffect(() => {
    if (successMsg === null) return;
    const timer = setTimeout(() => setSuccessMsg(null), 1000);
    return () => clearTimeout(timer);
  }, [successMsg, setSuccessMsg]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || successMsg !== null || !validateAll()) return;

    const draft: CommentCreateDraft = {
      parentId: null,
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

  return {
    input,
    displayName,
    showGuestName: !viewer,
    loading,
    errorMsg,
    successMsg,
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
