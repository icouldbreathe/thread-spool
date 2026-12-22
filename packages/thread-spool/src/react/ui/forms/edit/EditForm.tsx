import { memo } from "react";
import type { FormLock } from "../layout/formLock";
import { EditFormView } from "./EditFormView";
import { useEditForm } from "./useEditForm";
import type { Comment } from "@/core/models/comment";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";

interface Props {
  comment: Comment;
  onClose: () => void;
  /** The reader may no longer edit: the form locks, and can still be cancelled. */
  lock?: FormLock;
}

function EditForm({ comment, onClose, lock }: Props) {
  const { classNames } = usePresentation();
  const { formHelp } = useThreadSpoolConfig();
  const form = useEditForm(comment, onClose, lock);

  return (
    <EditFormView
      {...form}
      lock={lock}
      formHelp={formHelp}
      onCancel={onClose}
      className={classNames.form}
    />
  );
}

export default memo(EditForm);
