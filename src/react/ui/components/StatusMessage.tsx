import { memo, useState, useEffect } from "react";
import SlideExpand from "./SlideExpand";
import ErrorMessage from "./ErrorMessage";
import Throbber from "./Throbber";

export const StatusMessage = memo(function StatusMessage({
  loading,
  errorMsg,
  successMsg,
  loadingText = "",
}: {
  loading: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  loadingText?: string;
}) {
  const [displayedMessage, setDisplayedMessage] = useState<{
    text: string;
    type: "error" | "success" | "loading";
  } | null>(null);

  // Effect to manage displayed messages for smooth animations
  useEffect(() => {
    if (errorMsg) {
      setDisplayedMessage({ text: errorMsg, type: "error" });
    } else if (successMsg) {
      setDisplayedMessage({ text: successMsg, type: "success" });
    } else if (loading) {
      setDisplayedMessage({ text: loadingText, type: "loading" });
    } else {
      // When messages/loading are cleared, wait for animation to finish before removing text
      const timer = setTimeout(() => {
        setDisplayedMessage(null);
      }, 300); // Should match the transition duration
      return () => clearTimeout(timer);
    }

    return () => {};
  }, [errorMsg, successMsg, loading, loadingText]);

  return (
    <SlideExpand
      isOpen={!!((errorMsg || successMsg || loading) && displayedMessage)}
      unmountOnExit
    >
      {displayedMessage?.type === "error" && (
        <ErrorMessage
          error={displayedMessage.text}
          variant="inline"
          className="px-4 py-2"
        />
      )}
      {displayedMessage?.type === "success" && (
        <p
          id="comment-success"
          className="px-4 py-2 text-xs text-teal-600 dark:text-teal-400"
          role="status"
        >
          {displayedMessage.text}
        </p>
      )}
      {displayedMessage?.type === "loading" && (
        <p
          id="comment-loading"
          className="px-4 py-2 text-xs text-foreground"
          role="status"
          aria-live="polite"
        >
          <Throbber /> {displayedMessage.text}
        </p>
      )}
    </SlideExpand>
  );
});
