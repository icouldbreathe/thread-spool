import { memo } from "react";
import { useCommentForm } from "../../../client/context/CommentFormContext";
import { StatusMessage } from "../StatusMessage";
import Throbber from "../Throbber";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolContext";

export const CommentFormInput = memo(function CommentFormInput() {
  const { maxCommentLength, maxDisplayNameLength } = useThreadSpoolConfig();
  const {
    onSubmit,
    user,
    setEmail,
    setErrorMsg,
    email,
    loading,
    displayName,
    setDisplayName,
    input,
    setInput,
    errorMsg,
    successMsg,
    signOut,
  } = useCommentForm();

  return (
    <form
      className="flex flex-col sm:flex-row sm:justify-between"
      id="comment-form"
      onSubmit={onSubmit}
      aria-label="Comment form"
    >
      <div className="w-full">
        <div className="flex items-center justify-between border-b-2 border-dashed border-border text-xs sm:text-sm">
          <div className="flex w-full">
            {user ? null : (
              <div className="flex w-full text-foreground/80">
                <div className="relative flex w-full justify-between">
                  <label htmlFor="email" className="sr-only">
                    Email
                  </label>
                  <input
                    id="email"
                    type="text"
                    placeholder="Email"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      setErrorMsg(null);
                    }}
                    disabled={loading}
                    className="w-full bg-transparent pt-3 pr-12 pb-2 pl-4 text-sm leading-4 focus:outline-none sm:text-base"
                    aria-label="Email"
                    aria-invalid={displayName.length === maxDisplayNameLength}
                    aria-describedby="name-char-count"
                  />
                </div>
                <div className="relative w-full justify-between border-l-2 border-dashed border-border">
                  <label htmlFor="displayName" className="sr-only">
                    Name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    placeholder="Name"
                    value={displayName}
                    onChange={e => {
                      setDisplayName(e.target.value);
                      setErrorMsg(null);
                    }}
                    disabled={loading}
                    maxLength={maxDisplayNameLength}
                    className="w-full bg-transparent pt-3 pr-12 pb-2 pl-4 text-sm leading-4 focus:outline-none sm:text-base"
                    aria-label="Name"
                    aria-invalid={displayName.length === maxDisplayNameLength}
                    aria-describedby="name-char-count"
                  />
                  {displayName.length > maxDisplayNameLength * 0.7 && (
                    <span
                      id="name-char-count"
                      className={`pointer-events-none absolute top-1 right-1 text-xs ${displayName.length >= maxDisplayNameLength ? "text-error" : "opacity-60"}`}
                    >
                      {displayName.length}/{maxDisplayNameLength}
                    </span>
                  )}
                </div>
              </div>
            )}

            {user && (
              <div className="flex w-full flex-row justify-between">
                <div className="flex items-center gap-x-2 px-4 py-2">
                  {user.user_metadata?.avatar_url && (
                    <img
                      src={user.user_metadata?.avatar_url}
                      alt="avatar"
                      width={28}
                      height={28}
                      className="inline-block rounded-full"
                    />
                  )}
                  <span className="flex flex-row items-center gap-x-2">
                    Signed in as{" "}
                    <b className="wrap-anywhere">
                      {user.user_metadata?.full_name ||
                        user.user_metadata?.user_name}
                    </b>
                    <span className="text-xs opacity-60">{`(${user.email})`}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="block items-center px-4 py-2 whitespace-nowrap hover:text-accent"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className={`flex justify-end pt-1 pr-1 pl-4`}>
            <span
              id="comment-char-count"
              className={`pointer-events-none text-xs ${input.length >= maxCommentLength ? "text-error" : "opacity-60"} ${input.length > 0 ? "" : "invisible"}`}
            >
              {input.length}/{maxCommentLength}
            </span>
          </div>
          <label htmlFor="comment-text" className="sr-only">
            Comment text
          </label>
          <textarea
            id="comment-text"
            placeholder="Add a comment..."
            value={input}
            onChange={e => {
              setInput(e.target.value);
              setErrorMsg(null);
            }}
            disabled={loading}
            maxLength={maxCommentLength}
            className="block min-h-20 w-full resize-y bg-transparent px-4 pb-2 text-xs text-foreground/80 focus:outline-none sm:text-sm"
            aria-label="Comment text"
            aria-invalid={input.length === maxCommentLength}
            aria-describedby={[
              "comment-char-count",
              errorMsg && "comment-error",
              successMsg && "comment-success",
              loading && "comment-loading",
            ]
              .filter(Boolean)
              .join(" ")}
          />
          <StatusMessage
            loading={loading}
            errorMsg={errorMsg}
            successMsg={successMsg}
            loadingText="Posting.."
          />
        </div>
      </div>

      <div className="flex w-full justify-between gap-2 border-t-2 border-dashed border-border sm:w-fit sm:flex-row-reverse sm:self-auto sm:border-t-0">
        {(() => {
          const isDisabled =
            loading ||
            !input.trim() ||
            input.length > maxCommentLength ||
            successMsg !== null;
          return (
            <button
              role="button"
              type="submit"
              disabled={isDisabled}
              aria-disabled={isDisabled}
              className="min-w-20 cursor-pointer border-r-2 border-dashed border-border px-4 py-2 font-bold uppercase hover:text-accent disabled:cursor-default disabled:text-border disabled:hover:text-border sm:border-r-0 sm:border-l-2"
            >
              {loading ? <Throbber /> : "Post"}
            </button>
          );
        })()}
      </div>
    </form>
  );
});
