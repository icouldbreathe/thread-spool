import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import { SessionControls } from "../session/SessionControls";
import { ComposerForm } from "./ComposerForm";
import { useCommentForm } from "./useCommentForm";
import { usePresentation } from "../context/PresentationContext";
import styles from "./forms.module.css";

export function Composer() {
  const { viewer, onSignIn } = useThreadSpoolSession();
  const { allowAnonymous, formHelp, defaultAuthenticatedAvatarUrl } = useThreadSpoolConfig();
  const form = useCommentForm();
  const { classNames } = usePresentation();
  const showSession = Boolean(viewer || onSignIn);
  return (
    <div className={styles.region}>
      <div className={styles.composerShell}>
        {showSession && (
          <div className={styles.session}>
            {!viewer && allowAnonymous && (
              <span className={styles.sessionGuest}>
                <span>
                  <span className={styles.sessionPrefix}>Commenting as a </span>
                  <span className={styles.sessionGuestName}>guest</span>
                </span>
              </span>
            )}
            <SessionControls defaultAvatarUrl={defaultAuthenticatedAvatarUrl} />
          </div>
        )}
        <ComposerForm {...form} formHelp={formHelp} className={classNames.form} />
      </div>
    </div>
  );
}
