import { RootCommentFormView } from "./RootCommentFormView";
import { useCreateForm } from "./useCreateForm";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";

/**
 * The discussion's form for a root comment. Unlike the reply and edit forms it
 * takes no props, and its only parent is Composer, so it is not memoized.
 */
export function RootCommentForm() {
  const { classNames } = usePresentation();
  const { formHelp } = useThreadSpoolConfig();
  const form = useCreateForm();
  return <RootCommentFormView {...form} formHelp={formHelp} className={classNames.form} />;
}
