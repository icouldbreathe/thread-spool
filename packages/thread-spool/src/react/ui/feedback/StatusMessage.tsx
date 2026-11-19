import styles from "./feedback.module.css";
import { memo, useId } from "react";
import LoadingIndicator from "../primitives/LoadingIndicator";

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
  // The message is rendered from the current state, so it appears and clears in the same
  // commit: there is no retained copy to time out afterwards.
  const message = errorMsg
    ? { text: errorMsg, type: "error" as const }
    : successMsg
      ? { text: successMsg, type: "success" as const }
      : loading
        ? { text: loadingText, type: "loading" as const }
        : null;

  return (
    <div id={id ?? generatedId}>
      {message && (
        <p
          className={styles.status}
          data-status={message.type}
          role={message.type === "error" ? "alert" : "status"}
        >
          {message.type === "loading" && <LoadingIndicator />}
          {message.text}
        </p>
      )}
    </div>
  );
});
