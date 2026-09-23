import { memo, useEffect, useRef } from "react";
import { useCommentInput } from "../../../client/hooks/useCommentInput";
import { useSubmitComment } from "../../../client/hooks/useSubmitComment";
import { useCommentActions } from "../../../client/context/CommentActionContext";
import SlideExpand from "../SlideExpand";
import IconGithubBrand from "@/react/ui/components/icons/IconGithubBrand";
import { useAuth } from "@/react/client/hooks/useAuth";
import { CommentFormProvider } from "../../../client/context/CommentFormContext";
import { OTPForm } from "./OTPForm";
import { CommentFormInput } from "./CommentFormInput";
import { useOTP } from "../../../client/hooks/useOTP";

const IconGithubBrandMemo = memo(IconGithubBrand);

function CommentForm() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { postId, replyTo, setReplyTo, onNewComment } = useCommentActions();
  const commentInputState = useCommentInput({
    draftEnabled: true,
  });
  const authState = useAuth();
  const { loading, submitComment, isSuccess, isError } =
    useSubmitComment(postId);

  const {
    input,
    setInput,
    validateAll,
    displayName,
    setSuccessMsg,
    email,
    setErrorMsg,
  } = commentInputState;

  const { user, signInWithGitHub } = authState;

  const otpFlow = useOTP();

  useEffect(() => {
    return () => clearTimeout(timeoutRef.current!);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAll()) return;

    if (!user) {
      try {
        await otpFlow.requestVerification(displayName, email);
      } catch (error) {
        setErrorMsg(
          error instanceof Error
            ? error.message
            : "Unable to start email verification."
        );
        return;
      }
    }

    submitComment(
      { input, displayName, parentId: replyTo?.id },
      {
        onSuccess: data => {
          setReplyTo?.(null);
          setInput("");
          setSuccessMsg("Posted!");
          onNewComment(data.comment);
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
    ...authState,
    onSubmit: handleSubmit,
    loading,
    submitComment,
    isSuccess,
    isError,
  };

  return (
    <CommentFormProvider value={contextValue}>
      <div className="my-4">
        {!user && (
          <div className="inline-block rounded-t-md border-t-2 border-r-2 border-l-2 border-dashed border-border">
            <div className="inline">
              <button
                type="button"
                onClick={signInWithGitHub}
                className="px-4 py-2 whitespace-normal hover:text-accent sm:whitespace-nowrap"
              >
                <div className="flex flex-row items-center gap-x-2 sm:gap-x-4">
                  <IconGithubBrandMemo className="size-5" />
                  <span className="text-xs sm:text-sm">
                    Sign in with GitHub
                  </span>
                </div>
              </button>
            </div>
          </div>
        )}

        <div className="relative rounded-md border-2 border-dashed border-border">
          <SlideExpand isOpen={otpFlow.isOpen} unmountOnExit>
            <OTPForm
              onClose={otpFlow.handleClose}
              onSuccess={otpFlow.handleSuccess}
              onResend={otpFlow.resendVerification}
              userEmail={email}
            />
          </SlideExpand>
          <SlideExpand isOpen={!otpFlow.isOpen}>
            <CommentFormInput />
          </SlideExpand>
        </div>
      </div>
    </CommentFormProvider>
  );
}

export default memo(CommentForm);
