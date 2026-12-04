import type { HTMLInputAutoCompleteAttribute } from "react";
import type { GuestNameOptions } from "./CommentFormLayout";

interface GuestNameInput {
  /** Whether the reader has to name themselves. Without it there is no name field. */
  showGuestName: boolean;
  /** The form is locked, so the name field is too. */
  locked: boolean;
  value: string;
  onValueChange: (value: string) => void;
  maxLength: number;
  /** Set by the form: the root comment form leaves it out, the reply form asks for "name". */
  autoComplete?: HTMLInputAutoCompleteAttribute;
}

/**
 * The name field the form views share. A locked form disables the field; the
 * writing line and the bar carry the reason.
 */
export function guestNameOptions({
  showGuestName,
  locked,
  ...field
}: GuestNameInput): GuestNameOptions | undefined {
  if (!showGuestName) return undefined;
  return {
    ...field,
    disabled: locked,
  };
}
