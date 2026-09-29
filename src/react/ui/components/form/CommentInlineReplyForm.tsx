import { memo, useEffect, useRef } from "react";
import { useCommentInput } from "../../../client/hooks/useCommentInput";
import { useSubmitComment } from "../../../client/hooks/useSubmitComment";
import { useCommentActions } from "../../../client/context/CommentActionContext";
import { useThreadSpoolSession } from "../../../client/context/SessionContext";
import { StatusMessage } from "../StatusMessage";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolContext";
import type { CommentCreateDraft } from "@/core/types";

interface Props {
  parentId: string;
  onCancel: () => void;
  onSuccess?: () => void;
}

function InlineReplyForm({ parentId, onCancel, onSuccess }: Props) {
  const { viewer } = useThreadSpoolSession();
  const {
    allowAnonymous,
    maxCommentLength,
    maxDisplayNameLength,
    inputMimeType,
  } = useThreadSpoolConfig();
  const { discussionId, onNewComment } = useCommentActions();
  const effectiveDiscussionId = discussionId ?? "";
  const { loading, submitComment } = useSubmitComment(effectiveDiscussionId);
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

  useEffect(() => {
    const timeout = setTimeout(() => {
      textareaRef.current?.focus();
    }, 300);

    return () => clearTimeout(timeout);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
          setSuccessMsg("Posted!");
          onNewComment(comment);
          setTimeout(() => {
            setSuccessMsg(null);
            setInput("");
            onSuccess?.();
          }, 1000);
        },
        onError: (error: Error) => {
          setErrorMsg(error.message);
        },
      }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="my-4">
      <div className="flex flex-col gap-2">
        <div>
          {!viewer && (
            <div className="relative w-full">
              <label htmlFor="inline-reply-name" className="sr-only">
                Name
              </label>
              <input
                id="inline-reply-name"
                type="text"
                placeholder={
                  allowAnonymous ? "Name" : "Sign in to post"
                }
                value={displayName}
                onChange={e => {
                  setDisplayName(e.target.value);
                  setErrorMsg(null);
                }}
                disabled={!allowAnonymous || loading}
                maxLength={maxDisplayNameLength}
                className="w-full rounded-t-md border-t-2 border-r-2 border-l-2 border-dashed border-border bg-background px-3 py-1 focus:outline-none"
                aria-label="Name"
                autoComplete="name"
              />
            </div>
          )}
          <label htmlFor="inline-reply-textarea" className="sr-only">
            Reply
          </label>
          <textarea
            id="inline-reply-textarea"
            ref={textareaRef}
            className={`block min-h-24 w-full resize-y ${viewer ? "rounded-md" : "rounded-b-md"} border-2 border-dashed border-border bg-background p-3 text-sm focus:outline-none`}
            placeholder="Write a reply..."
            value={input}
            maxLength={maxCommentLength}
            onChange={e => {
              setInput(e.target.value);
              setErrorMsg(null);
            }}
            disabled={loading}
          />
        </div>

        <StatusMessage
          loading={loading}
          errorMsg={errorMsg}
          successMsg={successMsg}
          loadingText="Posting.."
        />

        <div className="flex gap-2">
          <button
            type="submit"
            className="rounded-md border border-dashed bg-muted px-3 py-1 text-sm hover:border-accent disabled:opacity-60 disabled:hover:border-border"
            disabled={loading || !input.trim()}
          >
            Reply
          </button>
          <button
            type="button"
            className="rounded-md border border-dashed bg-muted px-3 py-1 text-sm hover:border-foreground/60"
            onClick={onCancel}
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
