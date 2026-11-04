import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./discussion.module.css";
import { useId, type ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { useDiscussionReset } from "../../client/hooks/useDiscussionReset";
import ErrorMessage from "../feedback/ErrorMessage";
import InfoButton from "../primitives/InfoButton";
import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";
import { layoutStyle } from "../utils/layout";
import { motionStyle } from "../utils/motion";

export default function DiscussionView({
  discussionId,
  children,
}: {
  discussionId: string;
  children: ReactNode;
}) {
  const headingId = useId();
  const { classNames, setRoot } = usePresentation();
  const onReset = useDiscussionReset(discussionId);

  return (
    <section
      ref={setRoot}
      className={joinClasses("thread-spool-root", styles.root, classNames.root)}
      style={{ ...layoutStyle, ...motionStyle }}
      aria-labelledby={headingId}
    >
      <div className={styles.headingRow}>
        <h3 id={headingId} className={styles.heading}>
          Comments
        </h3>
        <div className={styles.headingTools}>
          <InfoButton>
            Limited markdown is supported: links, lists, bold, italics, quotes, code blocks.
            <br />
            <br />
            Please be nice!
          </InfoButton>
        </div>
      </div>

      <ErrorBoundary
        fallbackRender={({ error, resetErrorBoundary }) => (
          <ErrorMessage
            message={getErrorMessage(
              error,
              "Something went wrong while displaying the discussion.",
            )}
            retry={resetErrorBoundary}
          />
        )}
        onError={(error) => console.error("Failed to render discussion:", error)}
        onReset={onReset}
      >
        {children}
      </ErrorBoundary>
    </section>
  );
}
