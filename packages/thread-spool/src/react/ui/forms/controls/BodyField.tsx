import type { Ref } from "react";
import styles from "../forms.module.css";
import controls from "../../primitives/primitives.module.css";

interface Props {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  describedBy?: string;
  invalid?: boolean;
  placeholder?: string;
  labelVisible?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}

/**
 * The writing line. It never truncates: a pasted or typed overflow stays so the
 * reader can trim it, and the form's bar carries the count and blocks the commit.
 */
export function BodyField({
  id,
  label,
  value,
  onValueChange,
  disabled,
  describedBy,
  invalid,
  placeholder,
  labelVisible = false,
  ref,
}: Props) {
  return (
    <>
      <label htmlFor={id} className={labelVisible ? styles.label : controls.visuallyHidden}>
        {label}
      </label>
      <textarea
        id={id}
        ref={ref}
        className={styles.field}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
      />
    </>
  );
}
