import { memo, useEffect, useRef } from "react";
import { useCommentInput } from "../../../client/hooks/useCommentInput";
import { useSubmitComment } from "../../../client/hooks/useSubmitComment";
import { useCommentActions } from "../../../client/context/CommentActionContext";
import { useThreadSpoolSession } from "../../../client/context/SessionContext";
import { CommentFormProvider } from "../../../client/context/CommentFormContext";
import { CommentFormInput } from "./CommentFormInput";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolContext";
import type { CommentCreateDraft } from "@/core/types";

function CommentForm() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { discussionId, replyTo, setReplyTo, onNewComment } =
    useCommentActions();
  const effectiveDiscussionId = discussionId ?? "";
  const { inputMimeType } = useThreadSpoolConfig();

  const commentInputState = useCommentInput({
    draftEnabled: true,
  });
  const { viewer, onSignIn, onSignOut } = useThreadSpoolSession();
  const submitMutation = useSubmitComment(effectiveDiscussionId);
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
        onError: (error: Error) => {
          setErrorMsg(error.message);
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
      <div className="my-4">
        {!viewer && onSignIn && (
          <div className="inline-block rounded-t-md border-t-2 border-r-2 border-l-2 border-dashed border-border">
            <div className="inline">
              <button
                type="button"
                onClick={() => onSignIn()}
                className="px-4 py-2 whitespace-normal hover:text-accent sm:whitespace-nowrap"
              >
                <span className="text-xs sm:text-sm">Sign in</span>
              </button>
            </div>
          </div>
        )}

        <div className="relative rounded-md border-2 border-dashed border-border">
          <CommentFormInput />
        </div>
      </div>
    </CommentFormProvider>
  );
}

export default memo(CommentForm);
