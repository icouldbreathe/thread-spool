import { memo } from "react";
import { EditFormView } from "./EditFormView";
import { useEditForm } from "./useEditForm";
import type { Comment } from "@/core/models/comment";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";

interface Props {
  comment: Comment;
  onClose: () => void;
}

function EditForm({ comment, onClose }: Props) {
  const { classNames } = usePresentation();
  const { formHelp } = useThreadSpoolConfig();
  const form = useEditForm(comment, onClose);
  return (
    <EditFormView {...form} formHelp={formHelp} onCancel={onClose} className={classNames.form} />
  );
}

export default memo(EditForm);
