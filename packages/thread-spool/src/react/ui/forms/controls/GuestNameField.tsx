import type { HTMLInputAutoCompleteAttribute } from "react";
import styles from "../forms.module.css";
import controls from "../../primitives/primitives.module.css";

interface Props {
  id: string;
  value: string;
  onValueChange: (value: string) => void;
  /** Past it the text is kept and marked, not cut: the form keeps its commit unavailable. */
  maxLength: number;
  disabled?: boolean;
  describedBy?: string;
  placeholder?: string;
  autoComplete?: HTMLInputAutoCompleteAttribute;
  showCount?: boolean;
  invalid?: boolean;
}

export function GuestNameField({
  id,
  value,
  onValueChange,
  maxLength,
  disabled,
  describedBy,
  placeholder = "Name",
  autoComplete,
  showCount = false,
  invalid,
}: Props) {
  const description =
    [describedBy, showCount ? `${id}-count` : undefined].filter(Boolean).join(" ") || undefined;
  return (
    <div className={styles.nameRow}>
      <div className={styles.name}>
        <label htmlFor={id} className={controls.visuallyHidden}>
          Name
        </label>
        <input
          id={id}
          type="text"
          className={styles.field}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-describedby={description}
          // Not the native attribute: its popup would pre-empt the form's own message.
          aria-required="true"
          aria-invalid={invalid || undefined}
        />
        {showCount && (
          <span id={`${id}-count`} className={styles.count} data-limit={value.length > maxLength}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
