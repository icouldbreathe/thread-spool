import { RootCommentFormView } from "./RootCommentFormView";
import { useCreateForm } from "./useCreateForm";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";

/** Takes no props and has one parent, so it is not memoized as the reply and edit forms are. */
export function RootCommentForm() {
  const { classNames } = usePresentation();
  const { formHelp } = useThreadSpoolConfig();
  const form = useCreateForm();
  return <RootCommentFormView {...form} formHelp={formHelp} className={classNames.form} />;
}
