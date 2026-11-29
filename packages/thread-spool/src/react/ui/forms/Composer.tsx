import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { SessionControls } from "../session/SessionControls";
import { ComposerForm } from "./ComposerForm";
import { useCommentForm } from "./useCommentForm";
import { usePresentation } from "../context/PresentationContext";
import styles from "./forms.module.css";

export function Composer() {
  const { viewer } = useThreadSpoolSession();
  const form = useCommentForm();
  const { classNames } = usePresentation();
  return (
    <div className={styles.region}>
      {!viewer && <SessionControls />}
      <ComposerForm
        {...form}
        className={classNames.form}
        header={viewer ? <SessionControls /> : undefined}
      />
    </div>
  );
}
