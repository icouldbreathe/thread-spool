import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./forms.module.css";
import { memo, useEffect } from "react";
import { useCommentInput } from "../../client/hooks/useCommentInput";
import { useSubmitComment } from "../../client/hooks/useSubmitComment";
import { useCommentActions } from "../../client/context/CommentActionContext";
import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { CommentComposerView } from "./CommentComposerView";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";
import type { CommentCreateDraft } from "@/core/models/commentDraft";
import { usePresentation } from "../context/PresentationContext";
import { DefaultSignInPrompt } from "./DefaultSignInPrompt";

function CommentForm() {
  const { components, classNames } = usePresentation();
  const SignInPrompt = components.SignInPrompt ?? DefaultSignInPrompt;

  const { onNewComment } = useCommentActions();

  const { inputMimeType, maxCommentLength, maxDisplayNameLength } = useThreadSpoolConfig();

  const commentInputState = useCommentInput();
  const { viewer, onSignIn, onSignOut } = useThreadSpoolSession();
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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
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
        onNewComment(comment);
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
    <div className={styles.region}>
      {!viewer && onSignIn && <SignInPrompt onSignIn={onSignIn} className={styles.signIn} />}
      <CommentComposerView
        input={input}
        displayName={displayName}
        viewer={viewer}
        loading={loading}
        errorMsg={errorMsg}
        successMsg={successMsg}
        maxCommentLength={maxCommentLength}
        maxDisplayNameLength={maxDisplayNameLength}
        className={classNames.form}
        onInputChange={(value) => {
          setInput(value);
          setErrorMsg(null);
        }}
        onDisplayNameChange={(value) => {
          setDisplayName(value);
          setErrorMsg(null);
        }}
        onSubmit={handleSubmit}
        onSignOut={onSignOut}
      />
    </div>
  );
}

export default memo(CommentForm);
