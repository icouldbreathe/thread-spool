import styles from "./primitives.module.css";

/**
 * Drawn rather than typed, so it looks the same in any host font. Decoration: the words beside it
 * say what is happening.
 */
export default function LoadingIndicator() {
  return (
    <svg
      className={styles.loadingIndicator}
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="8" r="6.4" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
