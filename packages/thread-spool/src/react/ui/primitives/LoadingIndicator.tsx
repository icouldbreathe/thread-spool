import styles from "./primitives.module.css";

/**
 * The busy mark: an arc of thread that winds and unwinds while it turns. It is
 * drawn rather than typed, so it looks the same on any host font stack, and it
 * is one 1em square coloured by `currentColor`, so a button or a status line only
 * has to set its own text colour. Purely decorative: the words beside it say what
 * is happening, and reduced motion holds the same arc still.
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
