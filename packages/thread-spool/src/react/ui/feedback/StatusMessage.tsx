import styles from "./feedback.module.css";
import { memo, useState, useEffect, useId } from "react";
import Collapsible from "../primitives/Collapsible";
import LoadingIndicator from "../primitives/LoadingIndicator";
import { UI_MOTION } from "../utils/motion";

export const StatusMessage = memo(function StatusMessage({
  id,
  loading,
  errorMsg,
  successMsg,
  loadingText = "",
}: {
  id?: string;
  loading: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  loadingText?: string;
}) {
  const generatedId = useId();
  const [displayedMessage, setDisplayedMessage] = useState<{
    text: string;
    type: "error" | "success" | "loading";
  } | null>(null);
  // Keep the message during its exit transition, sharing the animation duration.
  useEffect(() => {
    if (errorMsg) setDisplayedMessage({ text: errorMsg, type: "error" });
    else if (successMsg) setDisplayedMessage({ text: successMsg, type: "success" });
    else if (loading) setDisplayedMessage({ text: loadingText, type: "loading" });
    else {
      const timer = setTimeout(() => setDisplayedMessage(null), UI_MOTION.collapse);
      return () => clearTimeout(timer);
    }
  }, [errorMsg, successMsg, loading, loadingText]);
  return (
    <div id={id ?? generatedId}>
      <Collapsible
        isOpen={!!((errorMsg || successMsg || loading) && displayedMessage)}
        unmountOnExit
      >
        {displayedMessage && (
          <p
            className={styles.status}
            data-status={displayedMessage.type}
            role={displayedMessage.type === "error" ? "alert" : "status"}
          >
            {displayedMessage.type === "loading" && <LoadingIndicator />}
            {displayedMessage.text}
          </p>
        )}
      </Collapsible>
    </div>
  );
});
