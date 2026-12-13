import styles from "../forms.module.css";
import type { ThreadSpoolConfig } from "@/core/config";
import { validateDisplayName } from "@/core/validation";
import { BodyField } from "../controls/BodyField";
import { FormHelpButton } from "../controls/FormHelpButton";
import { lockMessage, type FormLock } from "./formLock";
import { GuestNameField } from "../controls/GuestNameField";
import {
  useEffect,
  useId,
  useRef,
  type FormEventHandler,
  type HTMLInputAutoCompleteAttribute,
  type ReactNode,
} from "react";
import { FormMessage } from "../../feedback/FormMessage";
import Button from "../../primitives/Button";
import { joinClasses } from "../../utils/classNames";

/** A count appears only once the text nears its limit. */
function nearsLimit(length: number, maxLength: number) {
  return length > maxLength * 0.7;
}

/** False where the browser has no popovers, and so none can be showing. */
function isShowing(popover: HTMLElement | null): popover is HTMLElement {
  return popover !== null && "showPopover" in popover && popover.matches(":popover-open");
}

export interface GuestNameOptions {
  value: string;
  onValueChange: (value: string) => void;
  maxLength: number;
  placeholder?: string;
  disabled?: boolean;
  autoComplete?: HTMLInputAutoCompleteAttribute;
}

export interface CommentFormLayoutProps {
  /** The form's accessible name. */
  label: string;
  bodyLabel: string;
  bodyLabelVisible?: boolean;
  bodyPlaceholder?: string;
  body: string;
  onBodyChange: (value: string) => void;
  maxCommentLength: number;
  /** Why the form is locked, if it is: the writing line is disabled and the reason shown. Cancel stays. */
  lock?: FormLock;
  /** Present when the reader has to name themselves. */
  guestName?: GuestNameOptions;
  header?: ReactNode;
  /** Help for the writer, opened from a button at the bar's inline start. */
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** The commit button. */
  actions: ReactNode;
  loading: boolean;
  errorMsg: string | null;
  onSubmit: FormEventHandler<HTMLFormElement>;
  /**
   * Present when the form can be dismissed. It renders Cancel and keeps the form
   * open: only a form with nothing to dismiss rests as one line.
   */
  onCancel?: () => void;
  /** Closing would lose nothing, so Escape cancels too. */
  pristine?: boolean;
  /** Focus the writing line on mount, with the caret after any existing text. */
  autoFocus?: boolean;
  className?: string;
}

/** A lock that was there before any writing, so the empty writing line itself names it. */
function namedInPlaceholder(lock: FormLock): boolean {
  return lock === "guests-off" || lock === "discussion-locked" || lock === "cannot-comment";
}

/**
 * Why a locked form is shut, for the bar. Where the placeholder says it, the placeholder is
 * gone once there is text, so the bar says it then.
 */
function lockNotice(lock: FormLock | undefined, body: string): string | null {
  if (!lock) return null;
  return !namedInPlaceholder(lock) || body.trim() ? lockMessage(lock) : null;
}

/**
 * The one arrangement every comment form shares: an optional header and guest
 * name, the writing line, and a bar with any help button and the outcome at
 * its inline start and the count (once the text nears its limit), Cancel and
 * commit button at its inline end. It owns no draft or write; the form using it
 * decides what is submitted and when the commit is available; Ctrl+Enter or
 * Cmd+Enter in the writing line presses that button. Text past maxCommentLength
 * is kept and marked rather than cut, so each form must keep its commit
 * unavailable then.
 */
export function CommentFormLayout({
  label,
  bodyLabel,
  bodyLabelVisible,
  bodyPlaceholder,
  body,
  onBodyChange,
  maxCommentLength,
  guestName,
  lock,
  header,
  formHelp,
  actions,
  loading,
  errorMsg,
  onSubmit,
  onCancel,
  pristine = false,
  autoFocus = false,
  className,
}: CommentFormLayoutProps) {
  const id = useId();
  const statusId = `${id}-status`;
  const countId = `${id}-count`;
  const overLimit = body.length > maxCommentLength;
  const showCount = nearsLimit(body.length, maxCommentLength);
  // Over its limit, or showing the error this name earns.
  const nameInvalid =
    guestName !== undefined &&
    (guestName.value.length > guestName.maxLength ||
      errorMsg === validateDisplayName(guestName.value, guestName.maxLength));
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const submitRef = useRef<HTMLDivElement | null>(null);
  const focusOnMount = useRef(autoFocus);
  const helpRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const wasLoading = useRef(false);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!focusOnMount.current || !textarea) return;
    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, []);

  // A failed submit returns to the writing line: disabling the form's controls
  // dropped focus. Focus the reader has since moved elsewhere stays where they put it.
  useEffect(() => {
    if (loading) {
      wasLoading.current = true;
      return;
    }
    if (!wasLoading.current) return;
    wasLoading.current = false;
    if (errorMsg === null) return;
    const { activeElement, body } = document;
    if (activeElement === body || formRef.current?.contains(activeElement)) {
      textareaRef.current?.focus({ preventScroll: true });
    }
  }, [loading, errorMsg]);

  return (
    <form
      ref={formRef}
      className={joinClasses("thread-spool-form", styles.form, className)}
      onSubmit={onSubmit}
      data-locked={lock ?? undefined}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          // Open help takes the whole key, and only it closes. The form hides it: left
          // to the browser, help opened by hover or focus takes a dialog around it along.
          const help = helpRef.current;
          if (isShowing(help)) {
            event.preventDefault();
            event.stopPropagation();
            help.hidePopover();
            return;
          }
          // Escape never discards writing, and a submit in flight keeps the form open.
          if (loading || !pristine || !onCancel) return;
          // The form takes the whole key, so a dialog around it does not close as well.
          event.preventDefault();
          event.stopPropagation();
          onCancel();
          return;
        }
        if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
        if (event.target !== textareaRef.current) return;
        if (event.repeat || event.nativeEvent.isComposing) return;
        // The commit button says whether there is anything to submit.
        const commit = submitRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]');
        if (!commit || commit.disabled) return;
        event.preventDefault();
        event.currentTarget.requestSubmit(commit);
      }}
      onBlur={(event) => {
        // Help belongs to its form. A press elsewhere closes it natively; this
        // covers focus moving on by keyboard.
        const next = event.relatedTarget;
        const help = helpRef.current;
        if (next && !event.currentTarget.contains(next) && isShowing(help)) help.hidePopover();
      }}
      aria-label={label}
      aria-busy={loading || undefined}
      data-dismissible={onCancel ? "" : undefined}
    >
      {header}
      {guestName && (
        <GuestNameField
          id={`${id}-name`}
          describedBy={statusId}
          value={guestName.value}
          onValueChange={guestName.onValueChange}
          placeholder={guestName.placeholder}
          disabled={guestName.disabled || loading}
          maxLength={guestName.maxLength}
          autoComplete={guestName.autoComplete}
          showCount={nearsLimit(guestName.value.length, guestName.maxLength)}
          invalid={nameInvalid}
        />
      )}
      <BodyField
        id={`${id}-text`}
        ref={textareaRef}
        label={bodyLabel}
        labelVisible={bodyLabelVisible}
        placeholder={lock && namedInPlaceholder(lock) ? lockMessage(lock) : bodyPlaceholder}
        value={body}
        onValueChange={onBodyChange}
        disabled={loading || lock !== undefined}
        invalid={overLimit}
        describedBy={showCount ? `${statusId} ${countId}` : statusId}
      />
      <div className={styles.barRow}>
        <div className={styles.bar}>
          <FormMessage
            id={statusId}
            errorMsg={errorMsg}
            notice={loading ? null : lockNotice(lock, body)}
          />
          <div className={styles.submit} ref={submitRef}>
            {showCount && (
              <span id={countId} className={styles.count} data-limit={overLimit}>
                {body.length}/{maxCommentLength}
              </span>
            )}
            {formHelp && <FormHelpButton help={formHelp} popoverRef={helpRef} />}
            {onCancel && (
              <Button type="button" variant="cancel" onClick={onCancel} disabled={loading}>
                Cancel
              </Button>
            )}
            {actions}
          </div>
        </div>
      </div>
    </form>
  );
}
