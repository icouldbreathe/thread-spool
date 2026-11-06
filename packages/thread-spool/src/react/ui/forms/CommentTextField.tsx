import type { Ref } from "react";
import styles from "./forms.module.css";
import controls from "../primitives/primitives.module.css";

interface Props {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  maxLength: number;
  disabled?: boolean;
  describedBy?: string;
  placeholder?: string;
  showCount?: boolean;
  labelVisible?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
}

export function CommentTextField({
  id,
  label,
  value,
  onValueChange,
  maxLength,
  disabled,
  describedBy,
  placeholder,
  showCount = false,
  labelVisible = false,
  ref,
}: Props) {
  const description =
    [describedBy, showCount ? `${id}-count` : undefined].filter(Boolean).join(" ") || undefined;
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
        maxLength={maxLength}
        disabled={disabled}
        placeholder={placeholder}
        aria-describedby={description}
      />
      {showCount && (
        <span id={`${id}-count`} className={styles.count} data-limit={value.length >= maxLength}>
          {value.length}/{maxLength}
        </span>
      )}
    </>
  );
}
