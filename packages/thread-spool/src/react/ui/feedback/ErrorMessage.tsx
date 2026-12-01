import type { Ref } from "react";
import styles from "./feedback.module.css";
import { joinClasses } from "../utils/classNames";
import LoadingIndicator from "../primitives/LoadingIndicator";

interface ErrorMessageProps {
  message?: string | null;
  retry?: () => void;
  /** Set while the retry is running: the button carries the attempt. */
  retrying?: boolean;
  retryRef?: Ref<HTMLButtonElement>;
  variant?: "inline" | "block";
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
