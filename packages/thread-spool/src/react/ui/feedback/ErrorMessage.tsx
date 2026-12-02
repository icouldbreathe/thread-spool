import type { Ref } from "react";
import styles from "./feedback.module.css";
import { joinClasses } from "../utils/classNames";
import LoadingIndicator from "../primitives/LoadingIndicator";

interface ErrorMessageProps {
  /** What went wrong. Nothing is drawn without one. */
  message?: string | null;
  /** Called when Try again is pressed. Without it the block has no button; the inline form never has one. */
  retry?: () => void;
  /** Set while the retry is running: the button carries the attempt. */
  retrying?: boolean;
  /** Put on the Try again button. */
  retryRef?: Ref<HTMLButtonElement>;
  /** A titled block with the retry button, or a single line. Defaults to block. */
  variant?: "inline" | "block";
  /** Layout hooks for the surface that places the message. */
  className?: string;
}

export default function ErrorMessage({
  message,
  retry,
  retrying = false,
  retryRef,
  variant = "block",
  className = "",
}: ErrorMessageProps) {
  if (!message) return null;

  if (variant === "inline") {
    return (
      <p className={joinClasses(styles.status, className)} data-status="error" role="alert">
        {message}
      </p>
    );
  }

  return (
    <div className={joinClasses(styles.error, className)} role="alert">
      <p className={styles.title}>Something went wrong</p>
      <p className={styles.detail}>{message}</p>
      {retry && (
        <button
          ref={retryRef}
          type="button"
          onClick={() => {
            if (!retrying) retry();
          }}
          className={styles.retry}
          // Not the native attribute, which would drop focus from the button pressed.
          aria-disabled={retrying || undefined}
          data-busy={retrying || undefined}
        >
          {retrying && <LoadingIndicator />}
          {retrying ? "Trying again" : "Try again"}
        </button>
      )}
    </div>
  );
}
