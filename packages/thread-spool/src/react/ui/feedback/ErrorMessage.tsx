import type { Ref } from "react";
import styles from "./feedback.module.css";
import { joinClasses } from "../utils/classNames";
import Button from "../primitives/Button";

interface ErrorMessageProps {
  message?: string | null;
  retry?: () => void;
  retrying?: boolean;
  retryRef?: Ref<HTMLButtonElement>;
  className?: string;
}

export default function ErrorMessage({
  message,
  retry,
  retrying = false,
  retryRef,
  className = "",
}: ErrorMessageProps) {
  if (!message) return null;

  return (
    <div className={joinClasses(styles.error, className)} role="alert">
      <p className={styles.title}>Something went wrong</p>
      <p className={styles.detail}>{message}</p>
      {retry && (
        <Button
          ref={retryRef}
          type="button"
          variant="retry"
          onClick={() => {
            if (!retrying) retry();
          }}
          className={styles.retry}
          // Not the native attribute, which would drop focus from the button pressed.
          aria-disabled={retrying || undefined}
          busy={retrying}
        >
          {retrying ? "Trying again" : "Try again"}
        </Button>
      )}
    </div>
  );
}
