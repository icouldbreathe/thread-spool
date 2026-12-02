import type { HTMLInputAutoCompleteAttribute } from "react";
import type { GuestNameOptions } from "./CommentFormLayout";

interface GuestNameInput {
  /** Whether the reader has to name themselves. Without it there is no name field. */
  showGuestName: boolean;
  /** Guests cannot post, so the name field asks for a sign-in instead. */
  signInRequired: boolean;
  value: string;
  onValueChange: (value: string) => void;
  maxLength: number;
  /** Set by the form: the root comment form leaves it out, the reply form asks for "name". */
  autoComplete?: HTMLInputAutoCompleteAttribute;
}

/**
 * The name field the form views share. When sign-in is required the field is
 * disabled and says so; otherwise it keeps the field's own "Name" placeholder.
 */
export function guestNameOptions({
  showGuestName,
  signInRequired,
  ...field
}: GuestNameInput): GuestNameOptions | undefined {
  if (!showGuestName) return undefined;
  return {
    ...field,
    placeholder: signInRequired ? "Sign in to post" : undefined,
    disabled: signInRequired,
  };
}
