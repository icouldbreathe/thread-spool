import { memo } from "react";
import { ReplyFormView } from "./ReplyFormView";
import { useCreateForm } from "./useCreateForm";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { usePresentation } from "../../context/PresentationContext";

interface Props {
  parentId: string;
  onCancel: () => void;
  onSuccess?: () => void;
}

function ReplyForm({ parentId, onCancel, onSuccess }: Props) {
  const { classNames } = usePresentation();
  const { formHelp } = useThreadSpoolConfig();
  const form = useCreateForm({ parentId, onSuccess });

  return (
    <ReplyFormView {...form} formHelp={formHelp} onCancel={onCancel} className={classNames.form} />
  );
}

export default memo(ReplyForm);
