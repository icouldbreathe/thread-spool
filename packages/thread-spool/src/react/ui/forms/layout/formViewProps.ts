import type { FormEventHandler } from "react";
import type { ThreadSpoolConfig } from "@/core/config";
import type { FormLock } from "./formLock";

/** What the root comment, reply and edit form views share. */
export interface FormViewProps {
  input: string;
  /** Why the form is locked, if it is: the text stays, and cannot be submitted. */
  lock?: FormLock;
  formHelp?: ThreadSpoolConfig["formHelp"];
  /** The fields are disabled, and the submit button says what is in progress. */
  loading: boolean;
  /** The failure to show in the bar. Null shows none. */
  errorMsg: string | null;
  /** Text past it is kept and marked, and cannot be submitted. */
  maxCommentLength: number;
  onInputChange: (value: string) => void;
  onSubmit: FormEventHandler<HTMLFormElement>;
  className?: string;
}

/** For a form opened on purpose, which the reader can cancel. */
export interface DismissibleFormViewProps extends FormViewProps {
  /** Called by Cancel, and by Escape while there is nothing to lose. */
  onCancel: () => void;
  /** Whether the writing line takes focus when the form opens. Defaults to true. */
  autoFocus?: boolean;
}
