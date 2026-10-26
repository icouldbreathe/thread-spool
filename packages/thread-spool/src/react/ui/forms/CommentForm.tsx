import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./forms.module.css";
import { memo, useEffect, useRef } from "react";
import { useCommentInput } from "../../client/hooks/useCommentInput";
import { useSubmitComment } from "../../client/hooks/useSubmitComment";
import { useCommentActions } from "../../client/context/CommentActionContext";
import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { CommentFormProvider } from "../../client/context/CommentFormContext";
import { CommentFormInput } from "./CommentFormInput";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";
import type { CommentCreateDraft } from "@/core/types";
import { usePresentation } from "../context/PresentationContext";
import { DefaultSignInPrompt } from "./DefaultSignInPrompt";

function CommentForm() {
  const { components } = usePresentation();
  const SignInPrompt = components.SignInPrompt ?? DefaultSignInPrompt;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { discussionId, replyTo, setReplyTo, onNewComment } =
    useCommentActions();
  
  const { inputMimeType } = useThreadSpoolConfig();

  const commentInputState = useCommentInput({
    draftEnabled: true,
    discussionId,
  });
  const { viewer, onSignIn, onSignOut } = useThreadSpoolSession();
  const submitMutation = useSubmitComment(discussionId);
  const { submitComment } = submitMutation;

  const { input, setInput, validateAll, displayName, setSuccessMsg, setErrorMsg } =
    commentInputState;

  useEffect(() => {
    return () => clearTimeout(timeoutRef.current!);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateAll()) return;

    const draft: CommentCreateDraft = {
      parentId: replyTo?.id ?? null,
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
          setReplyTo?.(null);
          setInput("");
          setSuccessMsg("Posted!");
          onNewComment(comment);
          timeoutRef.current = setTimeout(() => {
            setSuccessMsg(null);
          }, 1000);
        },
        onError: error => {
          setErrorMsg(getErrorMessage(error, "Something went wrong while posting. Check the discussion before trying again."));
        },
      }
    );
  };

  const contextValue = {
    ...commentInputState,
    ...submitMutation,
    onSubmit: handleSubmit,
    viewer,
    onSignOut,
  };

  return (
    <CommentFormProvider value={contextValue}>
      <div className={styles.region}>
        {!viewer && onSignIn && <SignInPrompt onSignIn={onSignIn} className={styles.signIn} />}
        <CommentFormInput />
      </div>
    </CommentFormProvider>
  );
}

export default memo(CommentForm);
