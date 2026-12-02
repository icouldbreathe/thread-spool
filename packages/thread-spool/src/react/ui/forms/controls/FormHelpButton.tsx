import { useId, type Ref } from "react";
import type { FormHelp } from "@/core/config";
import IconHelp from "../../primitives/icons/IconHelp";
import styles from "../forms.module.css";

interface Props {
  help: FormHelp;
  popoverRef: Ref<HTMLDivElement>;
}

/**
 * The button and the native popover it opens. The browser opens and closes the
 * popover and draws it over the page; the stylesheet places it by the button.
 */
export function FormHelpButton({ help, popoverRef }: Props) {
  const id = useId();
  // useId's punctuation is not valid in a CSS dashed identifier.
  const anchorName = `--thread-spool-help-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { information, formatting } = help;
  // Named after what it holds, so the button needs no wording of its own.
  const name = [information?.title, formatting?.title].filter(Boolean).join(", ");

  return (
    <>
      <button
        type="button"
        className={styles.helpButton}
        aria-label={name}
        popoverTarget={id}
        // Show rather than toggle: hover may have opened it before the press lands.
        popoverTargetAction="show"
        // Opens it on hover and keyboard focus too, where the browser knows how.
        // React's types do not know the attribute yet.
        {...{ interestfor: id }}
        // Focus stays in the writing line, which keeps a phone's keyboard up and
        // an empty composer open in browsers that do not focus a pressed button.
        onMouseDown={(event) => event.preventDefault()}
        style={{ anchorName }}
      >
        <IconHelp size={18} aria-hidden="true" />
      </button>
      {/* Focusable, so a press inside it keeps focus within the form, and in the tab
          order, so a keyboard can scroll long help. */}
      <div
        ref={popoverRef}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={name}
        tabIndex={0}
        className={styles.help}
        style={{ positionAnchor: anchorName }}
      >
        {information && (
          <div className={styles.helpSection}>
            <p className={styles.helpTitle}>{information.title}</p>
            {/* A blank line parts paragraphs, which sit closer than an empty line. */}
            {information.body
              .trim()
              .split(/\n\s*\n/)
              .map((paragraph, index) => (
                <p key={index} className={styles.helpText}>
                  {paragraph}
                </p>
              ))}
          </div>
        )}
        {formatting && (
          <div className={styles.helpSection}>
            <p className={styles.helpTitle}>{formatting.title}</p>
            <dl className={styles.helpList}>
              {formatting.formats.map(({ label, syntax }) => (
                <div key={`${label} ${syntax}`}>
                  <dt>{label}</dt>
                  <dd>
                    <code>{syntax}</code>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </>
  );
}
