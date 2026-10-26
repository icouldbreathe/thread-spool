import styles from "./feedback.module.css";
import { joinClasses } from "../utils/classNames";

interface ErrorMessageProps {
  message?: string | null;
  retry?: () => void;
  variant?: "inline" | "block";
  className?: string;
}

export default function ErrorMessage({
  message,
  retry,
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
    <div
      className={joinClasses(styles.error, className)}
    >
      <span className={styles.title}>
        {"(´•︵•`)"}
      </span>
      <p className={styles.title}>Something went wrong</p>
      <p className={styles.detail}>{message}</p>
      {retry && (
        <button
          onClick={retry}
          className={styles.retry}
        >
          Try again
        </button>
      )}
    </div>
  );
}
