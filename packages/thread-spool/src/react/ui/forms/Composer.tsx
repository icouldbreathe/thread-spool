import { useThreadSpoolSession } from "../../client/context/SessionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";
import { SessionControls } from "../session/SessionControls";
import { RootCommentForm } from "./create/RootCommentForm";
import styles from "./forms.module.css";

export function Composer() {
  const { viewer, onSignIn } = useThreadSpoolSession();
  const { allowAnonymous, defaultAuthenticatedAvatarUrl } = useThreadSpoolConfig();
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
        <RootCommentForm />
      </div>
    </div>
  );
}
