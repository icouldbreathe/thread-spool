import type { ComponentPropsWithRef } from "react";
import styles from "./primitives.module.css";
import LoadingIndicator from "./LoadingIndicator";
import { joinClasses } from "../utils/classNames";

export interface ButtonProps extends Omit<ComponentPropsWithRef<"button">, "type"> {
  /** Whether pressing it submits the form it sits in. Always stated, so none submits by default. */
  type: "button" | "submit";
  /** Its look: the commit button (default), a destructive one, Cancel or retry. */
  variant?: "commit" | "destructive" | "cancel" | "retry";
  /** Set while its action is running: the busy mark leads the label, and the label says so. */
  busy?: boolean;
  /** The label. A busy button's reads as the action in progress, such as "Posting". */
  children: string;
}

/**
 * The library's boxed button: a native `<button>` that forwards every attribute
 * and its ref, so the caller keeps deciding what is disabled and what is
 * described. Unavailable is the caller's to state too: a commit button uses
 * `disabled`, and one that must keep focus uses `aria-disabled`, which the retry
 * variant dims for. Busy only adds the mark and `data-busy`; it is not
 * unavailable by itself.
 */
export default function Button({
  variant = "commit",
  busy = false,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={joinClasses(styles.button, styles[variant], className)}
      data-busy={busy || undefined}
    >
      {busy && <LoadingIndicator />}
      {children}
    </button>
  );
}
