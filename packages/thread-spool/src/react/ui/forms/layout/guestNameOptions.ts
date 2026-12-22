import type { HTMLInputAutoCompleteAttribute } from "react";
import type { GuestNameOptions } from "./CommentFormLayout";

interface GuestNameInput {
  showGuestName: boolean;
  locked: boolean;
  value: string;
  onValueChange: (value: string) => void;
  maxLength: number;
  /** Set by the form: the root comment form leaves it out, the reply form asks for "name". */
  autoComplete?: HTMLInputAutoCompleteAttribute;
}

/** A locked form disables the field; the writing line and the bar carry the reason. */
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
