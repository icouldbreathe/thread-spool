import { useState, memo, useEffect, useRef } from "react";
import { useAuth } from "../../../client/hooks/useAuth";
import IconArrowRight from "@/react/ui/components/icons/IconArrowRight";
import { StatusMessage } from "../StatusMessage";

const IconArrowRightMemo = memo(IconArrowRight);

export const OTPForm = function OTPForm({
  onClose,
  onSuccess,
  onResend,
  userEmail,
}: {
  onClose: () => void;
  onSuccess: () => void;
  onResend: () => void;
  userEmail: string;
}) {
  const { verifyOtp } = useAuth();
  const [tokenInput, setTokenInput] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const tokenInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setErrorMsg("Password expired. Request a new email.");
    }, 60000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    tokenInputRef.current?.focus();
    tokenInputRef.current?.select();
    return () => {
      setErrorMsg("");
      setSuccessMsg("");
      setTokenInput("");
      tokenInputRef.current?.blur();
    };
  }, [userEmail]);

  const handleVerify = async () => {
    try {
      setLoading(true);
      await verifyOtp(tokenInput, userEmail);
      setSuccessMsg("Verification successful!");

      setTimeout(() => {
        onSuccess();
      }, 1000);
    } catch (error) {
      setErrorMsg(
        error instanceof Error ? error.message : "Unable to verify the code."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      setLoading(true);
      setErrorMsg("");
      setSuccessMsg("");
      await onResend();
      setSuccessMsg("Email sent!");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to resend the email.";
      setErrorMsg(message);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className={`rounded-md bg-muted p-8 dark:bg-muted`}>
      <div className="flex h-full w-full flex-col justify-baseline gap-y-8 sm:flex-row">
        <div className="flex w-4xl max-w-fit flex-col content-start gap-y-4 text-sm leading-tight text-foreground/90 sm:text-base">
          <p>
            An email has been sent to
            <span className="inline max-w-md font-bold tracking-wider wrap-anywhere whitespace-pre-wrap">
              {` ${userEmail} `}
            </span>
            with a one time password. Enter the password to verify your email.
          </p>

          <p className="text-xs tracking-normal text-foreground/70 sm:text-sm">
            Didn't get it?{" "}
            <button
              type="button"
              className="underline decoration-dashed decoration-1 underline-offset-4 hover:text-accent hover:underline focus:outline-none active:text-accent"
              onClick={handleResend}
            >
              Resend
            </button>
          </p>

          <p className="mt-auto">
            <button
              className="inline text-start text-sm hover:text-accent"
              type="button"
              onClick={onClose}
            >
              <IconArrowRightMemo className="mr-2 size-5 rotate-180" />
              Go Back
            </button>
          </p>
        </div>

        <div className="flex w-full flex-col justify-evenly border-t sm:border-none 2xl:flex-row">
          <div className="place-content-around content-center">
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex flex-col justify-around gap-x-4 gap-y-2 pt-8 text-center sm:pt-0 md:flex-row">
                <input
                  ref={tokenInputRef}
                  id="verification-code"
                  type="text"
                  placeholder="000000"
                  value={tokenInput}
                  onChange={e => setTokenInput(e.target.value)}
                  className="m-2 w-38 rounded-md border-2 border-solid border-foreground/20 bg-background px-2 pt-2.5 pb-2 text-center text-lg leading-0 tracking-widest focus:border-accent/80 focus:outline-none"
                  required
                />
                <button
                  type="button"
                  className="flex flex-row place-content-center items-center rounded-md text-center text-sm leading-0 tracking-wider hover:border-accent hover:text-accent focus:outline-none active:text-accent md:text-base"
                  onClick={() => handleVerify()}
                >
                  Submit
                  <IconArrowRightMemo className="mb-1 ml-2 size-5" />
                </button>
              </div>

              <StatusMessage
                loading={loading}
                errorMsg={errorMsg}
                successMsg={successMsg}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
