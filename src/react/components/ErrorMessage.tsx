import { AppError } from "../utils/errors";

interface ErrorMessageProps {
  error?: Error | AppError | string | null;
  retry?: () => void;
  variant?: "inline" | "block";
  className?: string;
}

export default function ErrorMessage({
  error,
  retry,
  variant = "block",
  className = "",
}: ErrorMessageProps) {
  if (!error) return null;

  const message =
    typeof error === "string"
      ? error
      : error instanceof AppError
        ? error.userFriendlyMessage
        : error.message;

  if (variant === "inline") {
    return (
      <p className={`mt-1 text-xs text-error ${className}`} role="alert">
        {message}
      </p>
    );
  }

  return (
    <div
      className={`mt-8 rounded-md border-2 border-dashed border-error p-4 text-center ${className}`}
    >
      <span className="block text-lg font-semibold text-error">
        {"(´•︵•`)"}
      </span>
      <p className="text-lg font-semibold text-error">Something went wrong</p>
      <p className="mt-2 text-sm text-error/80">{message}</p>
      {retry && (
        <button
          onClick={retry}
          className="mt-4 border-dashed px-4 py-2 text-sm font-semibold decoration-accent decoration-dashed decoration-2 underline-offset-8 hover:text-accent"
        >
          Try again
        </button>
      )}
    </div>
  );
}
