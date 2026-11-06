import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./discussion.module.css";
import { type ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { useDiscussionReset } from "../../client/hooks/useDiscussionReset";
import ErrorMessage from "../feedback/ErrorMessage";
import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";
import { layoutStyle } from "../utils/layout";
import { motionStyle } from "../utils/motion";

export default function DiscussionView({ children }: { children: ReactNode }) {
  const { classNames } = usePresentation();
  const onReset = useDiscussionReset();

  return (
    <section
      className={joinClasses("thread-spool-root", styles.root, classNames.root)}
      style={{ ...layoutStyle, ...motionStyle }}
      aria-label="Comments"
    >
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
